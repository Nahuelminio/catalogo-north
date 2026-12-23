import { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import { extractMl, extractPuffs, splitModeloGusto } from "../utils/model";

// Lo último que llegó de cada sucursal, en memoria: al volver de la ficha de
// un modelo (o cambiar a una sucursal ya vista) se muestra al instante y se
// actualiza por detrás
const enMemoria = new Map();

export default function useProductos(sucursalId) {
  const [productos, setProductos] = useState(() => enMemoria.get(String(sucursalId)) || []);
  const [loading,   setLoading]   = useState(false);
  const [errorMsg,  setErrorMsg]  = useState("");
  // Sucursal cuyos productos ya llegaron (o fallaron): sirve para saber que
  // terminó la carga, aunque la sucursal no tenga nada
  const [cargadoId, setCargadoId] = useState(() =>
    enMemoria.has(String(sucursalId)) ? sucursalId : null
  );

  const fetchData = (sucursalId, signal, isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    return api
      .get("/public/productos", {
        params: { sucursal_id: sucursalId, inStock: 1 },
        signal,
      })
      .then((r) => {
        if (signal.aborted) return;
        const lista = Array.isArray(r.data) ? r.data : [];
        enMemoria.set(String(sucursalId), lista);
        setProductos(lista);
      })
      .catch((err) => {
        if (err.code !== "ERR_CANCELED" && err.name !== "CanceledError")
          setErrorMsg(err.message || "No se pudo cargar el catálogo.");
      })
      .finally(() => {
        if (signal.aborted) return;
        if (!isRefresh) setLoading(false);
        setCargadoId(sucursalId);
      });
  };

  useEffect(() => {
    if (!sucursalId) return;

    const controller = new AbortController();
    setErrorMsg("");
    const guardados = enMemoria.get(String(sucursalId));
    if (guardados) {
      // Ya la vimos: se muestra enseguida y se refresca sin esqueletos
      setProductos(guardados);
      setCargadoId(sucursalId);
      fetchData(sucursalId, controller.signal, true);
    } else {
      setProductos([]);
      fetchData(sucursalId, controller.signal);
    }

    // Auto-refresh silencioso cada 3 minutos. Usa el mismo controller: si se
    // cambia de sucursal, un refresco en vuelo no pisa la lista nueva
    const interval = setInterval(() => {
      fetchData(sucursalId, controller.signal, true);
    }, 3 * 60 * 1000);

    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [sucursalId]); // eslint-disable-line react-hooks/exhaustive-deps

  const grupos = useMemo(() => {
    const map = new Map();
    for (const p of productos) {
      const { modelo, gusto } = splitModeloGusto(p.nombre);
      const key   = (modelo || "").toLowerCase().trim();
      const puffs = extractPuffs(p.nombre);
      const ml    = extractMl(p.nombre);

      if (!map.has(key))
        map.set(key, { modelo, puffs: puffs || null, ml: ml || null, gustos: [] });

      const g = map.get(key);
      if (!g.puffs && puffs) g.puffs = puffs;
      if (!g.ml    && ml)    g.ml    = ml;
      g.gustos.push({
        id:     p.id,
        gusto:  gusto || "Sin gusto",
        precio: p.precio ?? null,
        stock:  p.stock  ?? 0,
      });
    }

    return [...map.values()]
      .map((g) => ({ ...g, gustos: g.gustos.sort((a, b) => a.gusto.localeCompare(b.gusto)) }))
      .sort((a, b) => a.modelo.localeCompare(b.modelo));
  }, [productos]);

  return { grupos, loading, errorMsg, listo: Boolean(sucursalId) && cargadoId === sucursalId };
}
