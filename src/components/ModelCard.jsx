import React, { useId, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { ChevronDown, ArrowRight, Check, Plus } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import ModelImage from "./ModelImage";
import OtrasSucursales from "./OtrasSucursales";
import {
  getCanonical,
  getModelDesc,
  isAccesorioModelo,
  coincideTexto,
  terminosBusqueda,
  toSlug,
} from "../utils/model";

ModelCard.propTypes = {
  grupo: PropTypes.shape({
    modelo: PropTypes.string.isRequired,
    puffs: PropTypes.number,
    ml: PropTypes.number,
    gustos: PropTypes.arrayOf(
      PropTypes.shape({ id: PropTypes.any, gusto: PropTypes.string })
    ),
  }).isRequired,
  sucursalName: PropTypes.string,
  sucursalId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  sucursalPhone: PropTypes.string,
  index: PropTypes.number,
  /** Abierta sin que la toquen: cuando se busca un gusto, para ver que está. */
  forzarAbierta: PropTypes.bool,
  /** Texto buscado (en minúsculas): los gustos que coinciden van primero y resaltados. */
  resaltar: PropTypes.string,
  /** Claves ("modelo|gusto") que ya están en el pedido. */
  elegidos: PropTypes.instanceOf(Set),
  /** Suma o saca un gusto del pedido: recibe { clave, modelo, gusto, puffs }. */
  onToggleGusto: PropTypes.func,
  /** Otras sucursales donde hay este modelo: [{ id, nombre, km? }]. */
  tambienEn: PropTypes.array,
  onIrA: PropTypes.func,
  /** Arranca abierta (al volver de la ficha de este modelo). */
  abiertaInicial: PropTypes.bool,
  /** Se avisa antes de ir a la ficha, para poder volver a esta tarjeta. */
  onVerFicha: PropTypes.func,
};

export const claveGusto = (modelo, gusto) => `${modelo}|${gusto}`;

/**
 * Tarjeta compacta: una fila con foto chica, nombre y cuántos gustos hay. Al
 * tocarla se despliegan la descripción y los gustos: cada gusto se suma al
 * pedido, que se manda junto por WhatsApp desde la barra de abajo.
 * Antes cada modelo ocupaba casi una pantalla de celular entera.
 */
function ModelCard({
  grupo,
  sucursalName,
  sucursalId,
  sucursalPhone,
  index = 0,
  forzarAbierta = false,
  resaltar = "",
  elegidos,
  onToggleGusto,
  tambienEn = [],
  onIrA,
  abiertaInicial = false,
  onVerFicha,
}) {
  const { modelo, puffs, ml, gustos } = grupo;
  const [abiertaPorToque, setAbiertaPorToque] = useState(abiertaInicial);
  const abierta = forzarAbierta || abiertaPorToque;
  const bodyId = useId();

  const badgeText = puffs
    ? `${puffs.toLocaleString("es-AR")} puffs`
    : ml
    ? "LÍQUIDOS"
    : isAccesorioModelo(modelo)
    ? "ACCESORIO"
    : null;

  const cardMods =
    badgeText === "LÍQUIDOS"
      ? " is-liquid"
      : badgeText === "ACCESORIO"
      ? " is-acc"
      : "";

  const badgeClass =
    badgeText === "LÍQUIDOS"
      ? "badge badge-red"
      : badgeText === "ACCESORIO"
      ? "badge badge-muted"
      : "badge";

  const canonical = getCanonical(modelo);
  const desc = getModelDesc(modelo);
  const slug = toSlug(canonical);
  const cantidad = gustos.length;

  const terminos = useMemo(() => terminosBusqueda(resaltar), [resaltar]);
  const coincide = (g) => coincideTexto(g.gusto, terminos);
  const gustosOrdenados = resaltar
    ? [...gustos.filter(coincide), ...gustos.filter((g) => !coincide(g))]
    : gustos;

  return (
    <motion.article
      data-modelo={modelo}
      className={`group-card is-compact${cardMods}${abierta ? " is-open" : ""}`}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.3,
        ease: [0.25, 0.1, 0.25, 1],
        delay: Math.min(index * 0.04, 0.3),
      }}
    >
      <h2 className="mc-heading">
        <button
          type="button"
          className="mc-toggle"
          aria-expanded={abierta}
          aria-controls={bodyId}
          onClick={() => setAbiertaPorToque((v) => !v)}
        >
          <ModelImage modelo={modelo} as="span" chica />
          <span className="mc-info">
            <span className="model-title" title={modelo}>
              {modelo}
            </span>
            <span className="mc-meta">
              {badgeText && <span className={badgeClass}>{badgeText}</span>}
              <span className="mc-count">
                {cantidad} {cantidad === 1 ? "gusto" : "gustos"}
              </span>
            </span>
          </span>
          <ChevronDown className="mc-chevron" size={20} aria-hidden="true" />
        </button>
      </h2>

      <AnimatePresence initial={false}>
        {abierta && (
          <motion.div
            id={bodyId}
            className="mc-body"
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.25, 0.1, 0.25, 1] }}
          >
            <div className="mc-body-inner">
              {desc && <p className="model-desc">{desc}</p>}

              <p className="flavors-title">
                <FaWhatsapp aria-hidden="true" />
                Elegí los gustos y pedilos por WhatsApp
              </p>
              <ul className="flavor-list">
                {gustosOrdenados.map((g) => {
                  const clave = claveGusto(modelo, g.gusto);
                  const elegido = Boolean(elegidos?.has(clave));
                  return (
                    <li className="flavor-item" key={g.id}>
                      <button
                        type="button"
                        className={`flavor-link${coincide(g) ? " is-match" : ""}${
                          elegido ? " is-elegido" : ""
                        }`}
                        aria-pressed={elegido}
                        onClick={() =>
                          onToggleGusto?.({ clave, modelo, gusto: g.gusto, puffs })
                        }
                      >
                        {elegido ? (
                          <Check size={15} className="flavor-ico" aria-hidden="true" />
                        ) : (
                          <Plus size={15} className="flavor-ico" aria-hidden="true" />
                        )}
                        {g.gusto}
                      </button>
                    </li>
                  );
                })}
              </ul>

              <OtrasSucursales
                sucursales={tambienEn}
                onElegir={onIrA}
                titulo="También hay en:"
              />

              <Link
                to={`/modelo/${slug}`}
                state={{
                  modelo,
                  canonical,
                  puffs,
                  ml,
                  gustos,
                  sucursalId,
                  sucursalName,
                  sucursalPhone,
                }}
                className="mc-detail-link"
                onClick={() => onVerFicha?.(modelo)}
              >
                Ver ficha del modelo
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
}

export default React.memo(ModelCard);
