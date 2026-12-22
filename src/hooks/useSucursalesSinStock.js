import { useEffect, useState } from "react";
import { api } from "../api/client";

/**
 * Ids (como texto) de las sucursales que hoy no tienen nada en stock, para
 * mostrarlas apagadas en la fila de sucursales. La API de sucursales no dice
 * cuánto stock hay, así que se consulta cada una; se hace un rato después de
 * cargar para no demorar el catálogo que la persona está mirando.
 */
export default function useSucursalesSinStock(sucursales, activo = true) {
  const [sinStock, setSinStock] = useState(() => new Set());

  useEffect(() => {
    if (!activo || !sucursales.length) return;
    const controller = new AbortController();

    const timer = setTimeout(() => {
      Promise.all(
        sucursales.map((s) =>
          api
            .get("/public/productos", {
              params: { sucursal_id: s.id, inStock: 1 },
              signal: controller.signal,
            })
            .then((r) => (Array.isArray(r.data) && r.data.length === 0 ? String(s.id) : null))
            // Si una consulta falla no se la marca: mejor de más que apagar
            // una sucursal que sí tiene stock
            .catch(() => null)
        )
      ).then((ids) => {
        if (!controller.signal.aborted) setSinStock(new Set(ids.filter(Boolean)));
      });
    }, 1500);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [sucursales, activo]);

  return sinStock;
}
