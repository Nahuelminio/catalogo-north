import React from "react";
import PropTypes from "prop-types";
import { FILTROS } from "../utils/model";

FiltrosChips.propTypes = {
  /** categoría → cantidad de modelos */
  conteo: PropTypes.instanceOf(Map).isRequired,
  valor: PropTypes.string.isRequired,
  onCambiar: PropTypes.func.isRequired,
};

/** Filtros rápidos por tipo y puffs. Solo muestra los que tienen modelos. */
export default function FiltrosChips({ conteo, valor, onCambiar }) {
  const disponibles = FILTROS.filter((f) => f.id === "todos" || conteo.get(f.id));
  // Con una sola categoría (además de "Todos") no hay nada que filtrar
  if (disponibles.length <= 2) return null;

  return (
    <div className="filtros" role="group" aria-label="Filtrar modelos">
      {disponibles.map((f) => (
        <button
          key={f.id}
          type="button"
          className={`filtro${valor === f.id ? " is-active" : ""}`}
          aria-pressed={valor === f.id}
          onClick={() => onCambiar(f.id)}
        >
          {f.label}
        </button>
      ))}
    </div>
  );
}
