import React, { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import PropTypes from "prop-types";
import useHScrollDrag from "../hooks/useHScrollDrag";
import useStickyShadow from "../hooks/useStickyShadow";
import { formatoDistancia } from "../hooks/useCercania";

ToolbarChips.propTypes = {
  sucursales: PropTypes.arrayOf(
    PropTypes.shape({ id: PropTypes.any, nombre: PropTypes.string })
  ).isRequired,
  sucursalId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onSelect: PropTypes.func.isRequired,
  /** Ids de las sucursales que hoy no tienen nada en stock: se ven apagadas. */
  sinStock: PropTypes.instanceOf(Set),
  /** Km hasta cada sucursal (por id), si el cliente compartió su ubicación. */
  distancias: PropTypes.instanceOf(Map),
};

export default function ToolbarChips({ sucursales, sucursalId, onSelect, sinStock, distancias }) {
  const ref = useRef(null);
  useHScrollDrag(ref);
  useStickyShadow(ref);

  // La fila se desplaza sola hasta la sucursal elegida: si era una del final
  // (North Central, Santa Ana…) quedaba fuera de la pantalla y no se sabía
  // cuál estaba mirando.
  const primeraVez = useRef(true);
  useEffect(() => {
    const bar = ref.current;
    const chip = bar?.querySelector(".chip.is-active");
    if (!bar || !chip) return;
    const left = chip.offsetLeft - (bar.clientWidth - chip.offsetWidth) / 2;
    bar.scrollTo({
      left: Math.max(0, left),
      behavior: primeraVez.current ? "auto" : "smooth",
    });
    primeraVez.current = false;
    // sucursales cambia de orden al ordenar por cercanía: se vuelve a centrar
  }, [sucursalId, sucursales]);

  return (
    <nav className="toolbar" ref={ref} aria-label="Sucursales">
      {sucursales.map((s, i) => {
        const activa = String(s.id) === String(sucursalId);
        const vacia = sinStock?.has(String(s.id));
        const km = distancias?.get(String(s.id));
        return (
          <motion.button
            key={s.id}
            layout="position"
            className={`chip${activa ? " is-active" : ""}${vacia ? " is-empty" : ""}`}
            onClick={() => onSelect(s.id)}
            aria-pressed={activa}
            title={vacia ? "Sin stock por el momento" : undefined}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.22, delay: i * 0.045, ease: "easeOut" }}
            whileTap={{ scale: 0.94, transition: { duration: 0.08 } }}
          >
            {s.nombre}
            {km != null && <span className="chip-km">{formatoDistancia(km)}</span>}
          </motion.button>
        );
      })}
    </nav>
  );
}
