import React from "react";
import PropTypes from "prop-types";
import { MapPin, Loader2 } from "lucide-react";
import { formatoDistancia } from "../hooks/useCercania";

CercaniaBoton.propTypes = {
  estado: PropTypes.string.isRequired,
  onPedir: PropTypes.func.isRequired,
  /** La sucursal más cercana con stock: { nombre, km } */
  masCercana: PropTypes.shape({ nombre: PropTypes.string, km: PropTypes.number }),
};

/** Botón "Ver las más cercanas" arriba de la fila de sucursales. */
export default function CercaniaBoton({ estado, onPedir, masCercana }) {
  if (estado === "no-soportado") return null;

  if (estado === "ok") {
    return (
      <p className="cerca-info" role="status">
        <MapPin size={15} aria-hidden="true" />
        {masCercana ? (
          <span>
            La más cerca tuyo: <strong>{masCercana.nombre}</strong>{" "}
            ({formatoDistancia(masCercana.km)})
          </span>
        ) : (
          <span>Sucursales ordenadas por cercanía</span>
        )}
      </p>
    );
  }

  const pidiendo = estado === "pidiendo";
  return (
    <div className="cerca-wrap">
      <button
        type="button"
        className="cerca-btn"
        onClick={() => onPedir(true)}
        disabled={pidiendo}
      >
        {pidiendo ? (
          <Loader2 size={16} className="cerca-spin" aria-hidden="true" />
        ) : (
          <MapPin size={16} aria-hidden="true" />
        )}
        {pidiendo ? "Buscando tu ubicación…" : "Ver las sucursales más cercanas"}
      </button>
      {(estado === "denegado" || estado === "error") && (
        <p className="cerca-nota">
          {estado === "denegado"
            ? "No tenemos permiso para usar tu ubicación. Podés activarlo desde el candado de la barra del navegador."
            : "No pudimos obtener tu ubicación. Probá de nuevo."}
        </p>
      )}
    </div>
  );
}
