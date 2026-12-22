import React, { useId, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { ChevronDown, ArrowRight } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import ModelImage from "./ModelImage";
import { buildWaUrl } from "../api/client";
import {
  getCanonical,
  getModelDesc,
  isAccesorioModelo,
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
};

/**
 * Tarjeta compacta: una fila con foto chica, nombre y cuántos gustos hay. Al
 * tocarla se despliegan la descripción y los gustos, que abren WhatsApp.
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
}) {
  const { modelo, puffs, ml, gustos } = grupo;
  const [abiertaPorToque, setAbiertaPorToque] = useState(false);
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

  const coincide = (g) => Boolean(resaltar) && g.gusto.toLowerCase().includes(resaltar);
  const gustosOrdenados = resaltar
    ? [...gustos.filter(coincide), ...gustos.filter((g) => !coincide(g))]
    : gustos;

  return (
    <motion.article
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
                Tocá un gusto para pedirlo por WhatsApp
              </p>
              <ul className="flavor-list">
                {gustosOrdenados.map((g) => {
                  const href = buildWaUrl({
                    modelo,
                    gusto: g.gusto,
                    puffs,
                    sucursal: sucursalName,
                    sucursalId,
                    phone: sucursalPhone,
                  });
                  return (
                    <li className="flavor-item" key={g.id}>
                      <a
                        className={`flavor-link${coincide(g) ? " is-match" : ""}`}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Pedir ${modelo} ${g.gusto} por WhatsApp`}
                      >
                        <FaWhatsapp className="flavor-wa" aria-hidden="true" />
                        {g.gusto}
                      </a>
                    </li>
                  );
                })}
              </ul>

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
