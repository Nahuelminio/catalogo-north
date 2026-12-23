import { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import { coincideTexto, splitModeloGusto, terminosBusqueda } from "../utils/model";

// Último resultado, en memoria: al volver de una ficha ya está y no se vuelve
// a consultar todo si tiene menos de 3 minutos
let enMemoria = null;
let fechaMemoria = 0;
const VIGENCIA_MS = 3 * 60 * 1000;

/** Clave de un modelo para cruzarlo entre sucursales (igual que useProductos). */
export const claveModelo = (modelo = "") => modelo.toLowerCase().trim();

/**
 * Stock de todas las sucursales, para:
 *  - apagar las que no tienen nada (sinStock),
 *  - decir en qué otras sucursales hay un modelo o un gusto.
 * La API de sucursales no trae stock, así que se consulta cada una; se hace un
 * rato después de cargar para no demorar el catálogo que la persona mira.
 *
 * @returns {{
 *   listo: boolean,
 *   sinStock: Set<string>,
 *   dondeModelo: (modelo: string) => string[],          ids de sucursal
 *   buscar: (texto: string) => Map<string, number>,     id → cuántos modelos coinciden
 * }}
 */
export default function useStockGlobal(sucursales, activo = true) {
  // id de sucursal → [{ modelo, gusto }]
  const [porSucursal, setPorSucursal] = useState(() => enMemoria);

  useEffect(() => {
    if (!activo || !sucursales.length) return;
    if (enMemoria && Date.now() - fechaMemoria < VIGENCIA_MS) return;
    const controller = new AbortController();

    const timer = setTimeout(() => {
      Promise.all(
        sucursales.map((s) =>
          api
            .get("/public/productos", {
              params: { sucursal_id: s.id, inStock: 1 },
              signal: controller.signal,
            })
            .then((r) => [
              String(s.id),
              (Array.isArray(r.data) ? r.data : []).map((p) => splitModeloGusto(p.nombre)),
            ])
            // Si una consulta falla no se la marca vacía: mejor de más que
            // apagar una sucursal que sí tiene stock
            .catch(() => [String(s.id), null])
        )
      ).then((pares) => {
        if (controller.signal.aborted) return;
        enMemoria = new Map(pares);
        fechaMemoria = Date.now();
        setPorSucursal(enMemoria);
      });
    }, enMemoria ? 0 : 1500);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [sucursales, activo]);

  return useMemo(() => {
    const sinStock = new Set();
    // clave de modelo → Set de ids
    const modelos = new Map();
    if (porSucursal) {
      for (const [id, items] of porSucursal) {
        if (!items) continue;
        if (!items.length) sinStock.add(id);
        for (const { modelo } of items) {
          const k = claveModelo(modelo);
          if (!modelos.has(k)) modelos.set(k, new Set());
          modelos.get(k).add(id);
        }
      }
    }

    const dondeModelo = (modelo) => [...(modelos.get(claveModelo(modelo)) || [])];

    const buscar = (texto) => {
      const res = new Map();
      const terminos = terminosBusqueda(texto);
      if (!terminos.length || !porSucursal) return res;
      for (const [id, items] of porSucursal) {
        if (!items) continue;
        const coinciden = new Set(
          items
            .filter((i) => coincideTexto(i.modelo, terminos) || coincideTexto(i.gusto, terminos))
            .map((i) => claveModelo(i.modelo))
        );
        if (coinciden.size) res.set(id, coinciden.size);
      }
      return res;
    };

    return { listo: Boolean(porSucursal), sinStock, dondeModelo, buscar };
  }, [porSucursal]);
}
