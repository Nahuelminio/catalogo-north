import { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";

/** "Combo 2 - 2 Elfbar BC15000 - Itaembe" → "2 Elfbar BC15000" */
export function nombrePromo(nombre = "") {
  return nombre
    .replace(/^\s*combo\s*\d+\s*[-–:]\s*/i, "")
    .replace(/\s*[-–]\s*itaemb[eé]\s*$/i, "")
    .trim();
}

/**
 * El sistema guarda el vencimiento como una fecha (llega "2026-12-26T00:00:00Z"
 * o "…T03:00:00Z" según el servidor). Se toma solo el día, y la promo vale
 * todo ese día en Argentina: hasta las 23:59 del 26 inclusive.
 */
export const diaVence = (iso) => String(iso).slice(0, 10); // "2026-12-26"
const finDelDia = (iso) => new Date(`${diaVence(iso)}T23:59:59-03:00`).getTime();
export const fechaVence = (iso) => {
  const [, m, d] = diaVence(iso).split("-");
  return `${Number(d)}/${Number(m)}`;
};

export const formatoPrecio = (n) => `$${Math.round(n).toLocaleString("es-AR")}`;

/**
 * promos: las que se pueden armar en la sucursal elegida (hay stock de los
 * modelos del combo). activas: las vigentes en cualquier sucursal.
 * conPromo: Map id de sucursal → cantidad de combos disponibles ahí.
 */
// Última respuesta, en memoria, para no esperar de nuevo al volver de una ficha
let enMemoria = null;

export default function usePromos(sucursalId) {
  const [promos, setPromos] = useState(() => enMemoria || []);
  // true cuando terminó la primera carga (bien o mal): la página espera a
  // esto para mostrarse entera de una vez
  const [listo, setListo] = useState(() => enMemoria !== null);

  useEffect(() => {
    let vivo = true;
    const traer = () =>
      api
        .get("/public/promos")
        .then((r) => {
          enMemoria = Array.isArray(r.data) ? r.data : [];
          if (vivo) setPromos(enMemoria);
        })
        .catch(() => {}) // sin promos el catálogo sigue igual
        .finally(() => vivo && setListo(true));
    traer();
    const t = setInterval(traer, 3 * 60 * 1000);
    return () => {
      vivo = false;
      clearInterval(t);
    };
  }, []);

  // Vigentes en cualquier sucursal: el banner de arriba se ve en todas
  const activas = useMemo(() => {
    const ahora = Date.now();
    return promos
      .filter((p) => !p.solo_vendedores)
      .filter((p) => !p.vence || finDelDia(p.vence) > ahora)
      .map((p) => ({ ...p, titulo: nombrePromo(p.nombre) }));
  }, [promos]);

  // Sucursal (id) → cuántos combos se pueden armar ahí
  const conPromo = useMemo(() => {
    const m = new Map();
    for (const p of activas)
      for (const s of p.sucursales || [])
        if (s.disponible) m.set(String(s.id), (m.get(String(s.id)) || 0) + 1);
    return m;
  }, [activas]);

  const deSucursal = useMemo(() => {
    if (!sucursalId) return [];
    return activas
      .filter((p) =>
        p.sucursales?.some((s) => String(s.id) === String(sucursalId) && s.disponible)
      )
      .sort((a, b) => a.precio - b.precio);
  }, [activas, sucursalId]);

  return { promos: deSucursal, activas, conPromo, listo };
}
