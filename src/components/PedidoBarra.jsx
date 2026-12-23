import React, { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { motion, AnimatePresence } from "framer-motion";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

PedidoBarra.propTypes = {
  items: PropTypes.arrayOf(
    PropTypes.shape({
      clave: PropTypes.string,
      modelo: PropTypes.string,
      gusto: PropTypes.string,
      cant: PropTypes.number,
    })
  ).isRequired,
  sucursalName: PropTypes.string,
  urlWhatsApp: PropTypes.string,
  onCantidad: PropTypes.func.isRequired,
  onVaciar: PropTypes.func.isRequired,
};

/**
 * Barra fija abajo con los gustos elegidos. "Ver pedido" abre el detalle para
 * cambiar cantidades; "Pedir" abre WhatsApp con todo en un solo mensaje.
 */
export default function PedidoBarra({ items, sucursalName, urlWhatsApp, onCantidad, onVaciar }) {
  const [abierto, setAbierto] = useState(false);
  const unidades = items.reduce((t, i) => t + i.cant, 0);
  const hay = items.length > 0;

  // El botón flotante de WhatsApp se esconde mientras hay pedido: se pisaban
  useEffect(() => {
    document.body.classList.toggle("con-pedido", hay);
    return () => document.body.classList.remove("con-pedido");
  }, [hay]);

  useEffect(() => {
    if (!hay) setAbierto(false);
  }, [hay]);

  useEffect(() => {
    if (!abierto) return;
    const esc = (e) => e.key === "Escape" && setAbierto(false);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [abierto]);

  const texto = `${unidades} ${unidades === 1 ? "producto" : "productos"}`;

  return (
    <AnimatePresence>
      {hay && (
        <motion.div
          key="pedido"
          className="pedido"
          initial={{ y: 90, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 90, opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
        >
          <AnimatePresence initial={false}>
            {abierto && (
              <motion.div
                key="detalle"
                className="pedido-detalle"
                id="pedido-detalle"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.22 }}
              >
                <div className="pedido-detalle-inner">
                  <div className="pedido-detalle-head">
                    <p>
                      Tu pedido{sucursalName ? <> en <strong>{sucursalName}</strong></> : null}
                    </p>
                    <button
                      type="button"
                      className="pedido-icono"
                      onClick={() => setAbierto(false)}
                      aria-label="Cerrar detalle del pedido"
                    >
                      <X size={18} />
                    </button>
                  </div>
                  <ul className="pedido-lista">
                    {items.map((i) => (
                      <li key={i.clave} className="pedido-item">
                        <div className="pedido-item-txt">
                          <span className="pedido-item-gusto">{i.gusto}</span>
                          <span className="pedido-item-modelo">{i.modelo}</span>
                        </div>
                        <div className="pedido-cant" role="group" aria-label={`Cantidad de ${i.gusto}`}>
                          <button
                            type="button"
                            onClick={() => onCantidad(i.clave, i.cant - 1)}
                            aria-label={i.cant === 1 ? `Sacar ${i.gusto}` : "Uno menos"}
                          >
                            {i.cant === 1 ? <Trash2 size={15} /> : <Minus size={15} />}
                          </button>
                          <span aria-live="polite">{i.cant}</span>
                          <button
                            type="button"
                            onClick={() => onCantidad(i.clave, i.cant + 1)}
                            aria-label="Uno más"
                          >
                            <Plus size={15} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <button type="button" className="pedido-vaciar" onClick={onVaciar}>
                    Vaciar pedido
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="pedido-barra">
            <button
              type="button"
              className="pedido-ver"
              onClick={() => setAbierto((v) => !v)}
              aria-expanded={abierto}
              aria-controls="pedido-detalle"
            >
              <ShoppingBag size={18} aria-hidden="true" />
              <span>
                <strong>{texto}</strong>
                <small>{abierto ? "Ocultar" : "Ver pedido"}</small>
              </span>
            </button>
            <a
              className="pedido-enviar"
              href={urlWhatsApp}
              target="_blank"
              rel="noopener noreferrer"
            >
              <FaWhatsapp size={18} aria-hidden="true" />
              Pedir por WhatsApp
            </a>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
