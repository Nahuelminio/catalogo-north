import React from "react";
import PropTypes from "prop-types";
import { formatoDistancia } from "../hooks/useCercania";

OtrasSucursales.propTypes = {
  /** [{ id, nombre, km? }] ya ordenadas */
  sucursales: PropTypes.arrayOf(
    PropTypes.shape({ id: PropTypes.string, nombre: PropTypes.string, km: PropTypes.number })
  ).isRequired,
  onElegir: PropTypes.func.isRequired,
  titulo: PropTypes.node,
};

/** Chips de otras sucursales donde hay algo; al tocar una se cambia a esa. */
export default function OtrasSucursales({ sucursales, onElegir, titulo }) {
  if (!sucursales.length) return null;
  return (
    <div className="otras-suc">
      {titulo && <p className="otras-suc-titulo">{titulo}</p>}
      <ul className="otras-suc-lista">
        {sucursales.map((s) => (
          <li key={s.id}>
            <button type="button" className="otras-suc-chip" onClick={() => onElegir(s.id)}>
              {s.nombre}
              {s.km != null && <span className="chip-km">{formatoDistancia(s.km)}</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
