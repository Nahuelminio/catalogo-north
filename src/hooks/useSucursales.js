import { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import { SUCURSAL_INICIAL, SUCURSAL_NOMBRES, SUCURSAL_WA_LINKS, SUCURSALES_OCULTAS } from "../config";

/** Slug de una sucursal para el link fijo: "Weekend Bebidas" → "weekend-bebidas". */
export const slugSucursal = (s = "") =>
  String(s)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/**
 * Aplica los nombres de SUCURSAL_NOMBRES. El apodo del sistema se guarda en
 * apodo_sistema para que los links de QR viejos (/punto/north-shop) sigan andando.
 */
export const conNombreCatalogo = (x) => {
  const nombre = SUCURSAL_NOMBRES[String(x.id)];
  return nombre ? { ...x, apodo_sistema: x.apodo, apodo: nombre, nombre } : x;
};

/**
 * @param {string} [fija] Slug o id de una sucursal. Si viene, el catálogo queda
 *   clavado en esa (el link del QR de cada punto) y no se ofrece cambiarla.
 */
// Lista ya cargada (catálogo principal), para mostrarla al instante al volver
let enMemoria = null;

export default function useSucursales(fija) {
  const [sucursales, setSucursales] = useState(() => (!fija && enMemoria) || []);
  // Con sucursal fija no se arranca de la guardada: mostraría por un instante
  // el stock de otro punto mientras carga la lista.
  const [sucursalId, setSucursalIdState] = useState(
    () => {
      if (fija) return "";
      const saved = localStorage.getItem("sucursalId") || "";
      // Si la guardada es una oculta, se arranca vacío y se elige otra al cargar
      return SUCURSALES_OCULTAS.includes(saved) ? "" : saved;
    }
  );
  const [noEncontrada, setNoEncontrada] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/public/sucursales")
      .then((r) => {
        const list = (Array.isArray(r.data) ? r.data : [])
          .map(conNombreCatalogo)
          // por nombre (con los renombres ya puestos): #2 antes que #9
          .sort((a, b) =>
            String(a.apodo || a.nombre).localeCompare(String(b.apodo || b.nombre), "es", { numeric: true })
          );
        // Las ocultas no aparecen en el catálogo principal, pero su link de
        // punto (/punto/:slug) sigue funcionando si alguien tiene el QR
        const visibles = list.filter((x) => !SUCURSALES_OCULTAS.includes(String(x.id)));
        setSucursales(fija ? list : visibles);
        if (!fija) enMemoria = visibles;

        if (fija) {
          const buscada = slugSucursal(fija);
          const s = list.find(
            (x) =>
              String(x.id) === String(fija) ||
              [x.nombre_real, x.apodo, x.nombre, x.apodo_sistema].some(
                (n) => n && slugSucursal(n) === buscada
              )
          );
          if (s) {
            setSucursalIdState(String(s.id));
            // Se guarda para que el detalle del modelo, si lo recargan, siga
            // mostrando el stock de este punto
            localStorage.setItem("sucursalId", String(s.id));
          } else {
            setNoEncontrada(true);
          }
          return;
        }

        const saved = localStorage.getItem("sucursalId");
        const hasSaved = visibles.some((x) => String(x.id) === String(saved));
        // Primera visita: se abre en la que más variedad tiene, no en la
        // primera por orden alfabético (que solía ser una casi vacía)
        const inicial = visibles.find((x) => String(x.id) === SUCURSAL_INICIAL);
        const initialId = hasSaved
          ? String(saved)
          : inicial
          ? String(inicial.id)
          : visibles[0]
          ? String(visibles[0].id)
          : "";

        if (initialId && initialId !== sucursalId) {
          setSucursalIdState(initialId);
          localStorage.setItem("sucursalId", initialId);
        }
        if (!visibles.length) setError("No hay sucursales disponibles.");
      })
      .catch((err) =>
        setError(err.message || "No se pudieron cargar las sucursales.")
      );
  }, [fija]); // eslint-disable-line react-hooks/exhaustive-deps

  const sucursalName = useMemo(() => {
    const s = sucursales.find((x) => String(x.id) === String(sucursalId));
    if (!s) return "";
    return s.apodo || s.nombre || s.nombre_real || "";
  }, [sucursales, sucursalId]);

  const sucursalPhone = useMemo(() => {
    const s = sucursales.find((x) => String(x.id) === String(sucursalId));
    // Solo usamos el teléfono si la sucursal no tiene un link directo en el mapa
    const hasLink = Boolean(SUCURSAL_WA_LINKS[String(sucursalId)]);
    if (hasLink) return ""; // buildWaUrl usará el link del mapa
    if (s?.telefono) return String(s.telefono).replace(/[^\d]/g, "");
    return "";
  }, [sucursales, sucursalId]);

  const select = (id) => {
    setSucursalIdState(String(id));
    localStorage.setItem("sucursalId", String(id));
  };

  return { sucursales, sucursalId, setSucursalId: select, sucursalName, sucursalPhone, noEncontrada, error };
}
