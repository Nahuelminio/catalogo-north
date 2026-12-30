import React, { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { Check, ChevronDown, ChevronRight, Plus, Ticket } from "lucide-react";
import { PROMOS_BANNER, REGALO_PROMOS } from "../config";
import ModelImage from "./ModelImage";
import { splitModeloGusto } from "../utils/model";
import { fechaVence, formatoPrecio } from "../hooks/usePromos";
import { formatoDistancia } from "../hooks/useCercania";

export const clavePromo = (id) => `promo|${id}`;

/** El regalo de las promos, si todavía vale (si no, null) */
export const regaloActivo = () =>
  REGALO_PROMOS && Date.now() < new Date(REGALO_PROMOS.hasta).getTime() ? REGALO_PROMOS : null;

const primerVencimiento = (promos) => promos.map((p) => p.vence).filter(Boolean).sort()[0];

PromosBanner.propTypes = {
  /** Promos vigentes (de cualquier sucursal) */
  promos: PropTypes.array.isRequired,
  /** Cuántas hay en la sucursal elegida */
  enEsta: PropTypes.number.isRequired,
  /** Si en esta no hay: otras sucursales con combos [{ id, nombre, km?, cant }] */
  otras: PropTypes.array,
  onElegir: PropTypes.func,
};

/**
 * Banner de temporada arriba de todo, se elija la sucursal que se elija. Si
 * la sucursal tiene combos, al tocarlo baja a verlos; si no, despliega la
 * lista de sucursales que sí tienen para elegir una.
 */
export function PromosBanner({ promos, enEsta, otras = [], onElegir }) {
  const [abierto, setAbierto] = useState(false);
  const hayOtras = otras.length > 0 && Boolean(onElegir);

  // Al cambiar de sucursal se cierra la lista
  useEffect(() => {
    setAbierto(false);
  }, [enEsta]);

  if (!promos.length || (!enEsta && !hayOtras)) return null;
  const vence = primerVencimiento(promos);
  const { imagen, emoji, titulo, sub, tema } = PROMOS_BANNER;

  const tocar = () => {
    if (enEsta) {
      document.getElementById("promos")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      setAbierto((v) => !v);
    }
  };

  return (
    <div
      className={`promos-banner${imagen ? " con-imagen" : ""}${abierto ? " is-abierto" : ""}${
        tema ? ` tema-${tema}` : ""
      }`}
    >
      <div className="promos-banner-cabeza">
      {imagen && <img className="promos-img" src={imagen} alt="" aria-hidden="true" />}
      <button
        type="button"
        className="promos-banner-btn"
        onClick={tocar}
        aria-expanded={enEsta ? undefined : abierto}
        aria-controls={enEsta ? undefined : "promos-elegir"}
      >
        {vence && <span className="promos-kicker">Hasta el {fechaVence(vence)}</span>}
        <strong className="promos-banner-titulo">
          {emoji && !imagen && <span aria-hidden="true">{emoji} </span>}
          {titulo}
        </strong>
        <span className="promos-banner-sub">{sub}</span>
        <span className="promos-banner-ver">
          {enEsta ? (
            <>
              Ver {enEsta} {enEsta === 1 ? "promo" : "promos"}
              <ChevronDown size={15} aria-hidden="true" />
            </>
          ) : (
            <>
              {abierto ? "Elegí una sucursal" : "Ver dónde hay"}
              <ChevronDown
                size={15}
                aria-hidden="true"
                className={`promos-chev${abierto ? " is-up" : ""}`}
              />
            </>
          )}
        </span>
      </button>
      </div>

      {abierto && (
        <ul className="promos-elegir" id="promos-elegir">
          {otras.map((s) => (
            <li key={s.id}>
              <button type="button" onClick={() => onElegir(s.id)}>
                <span className="promos-elegir-nombre">{s.nombre}</span>
                <span className="promos-elegir-meta">
                  {s.cant} {s.cant === 1 ? "promo" : "promos"}
                  {s.km != null && <> · {formatoDistancia(s.km)}</>}
                </span>
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

PromosFila.propTypes = {
  promos: PropTypes.array.isRequired,
  elegidos: PropTypes.instanceOf(Set).isRequired,
  onToggle: PropTypes.func.isRequired,
};

/** Combos de la sucursal; al tocar uno se suma al pedido de WhatsApp. */
export default function PromosFila({ promos, elegidos, onToggle }) {
  if (!promos.length) return null;
  const regalo = regaloActivo();

  return (
    <section className="promos" id="promos" aria-labelledby="promos-titulo">
      <div className="promos-head">
        <h2 id="promos-titulo">Promos</h2>
        <span>Los gustos los elegís en el chat</span>
      </div>

      {regalo && (
        <div className="regalo">
          {regalo.imagen && <img className="regalo-img" src={regalo.imagen} alt="" aria-hidden="true" />}
          <span className="regalo-txt">
            <span className="regalo-kicker">
              <Ticket size={13} aria-hidden="true" /> Regalo
            </span>
            <strong>{regalo.titulo}</strong>
            <span className="regalo-sub">{regalo.sub}</span>
          </span>
        </div>
      )}

      <ul className="promos-lista">
        {promos.map((p) => {
          const elegida = elegidos.has(clavePromo(p.id));
          // "Vaporesso Dojo Sphere S - 40.000 puffs" → modelo y puffs, para la foto
          const modelos = (p.modelos || []).map((m) => splitModeloGusto(m.nombre).modelo);
          const puffs = (p.modelos || [])
            .map((m) => String(m.nombre).match(/([\d.]+)\s*puffs/i)?.[1])
            .find(Boolean);
          // "1 Dinner Lady Luma 40K + 1 Elfbar BC15000" → sin los "1" sueltos
          const nombre = p.titulo.replace(/^\d+\s*x?\s+/i, "").replace(/\+\s*1\s+/g, "+ ");
          return (
            <li key={p.id}>
              <button
                type="button"
                className={`promo${elegida ? " is-elegida" : ""}`}
                aria-pressed={elegida}
                aria-label={`Combo ${p.cantidad} ${nombre}, ${formatoPrecio(p.precio)}. ${
                  elegida ? "En el pedido" : "Sumar al pedido"
                }`}
                onClick={() => onToggle(p)}
              >
                <span className="promo-media" aria-hidden="true">
                  {p.cantidad > 1 && <span className="promo-cant">{p.cantidad}x</span>}
                  {regalo && (
                    <span className="promo-regalo">
                      <Ticket size={11} /> {regalo.etiqueta}
                    </span>
                  )}
                  <span className={`promo-fotos${modelos.length > 1 ? " is-doble" : ""}`}>
                    {modelos.slice(0, 2).map((m) => (
                      <span className="promo-foto" key={m}>
                        <ModelImage modelo={m} as="span" chica />
                      </span>
                    ))}
                  </span>
                </span>
                <span className="promo-cuerpo">
                  <span className="promo-titulo">{nombre}</span>
                  {puffs && <span className="promo-puffs">{puffs} puffs</span>}
                  <span className="promo-precios">
                    <span className="promo-precio">{formatoPrecio(p.precio)}</span>
                    {/* Sin precio por unidad en los combos mixtos ("1 Luma +
                        1 Elfbar"): cada modelo vale distinto. En el de Dojo
                        los dos modelos son opciones del mismo precio. */}
                    {p.cantidad > 1 && !/\s\+\s/.test(p.titulo) && (
                      <span className="promo-cu">{formatoPrecio(p.precio / p.cantidad)} c/u</span>
                    )}
                  </span>
                  <span className="promo-cta" aria-hidden="true">
                    {elegida ? (
                      <>
                        <Check size={15} /> En el pedido
                      </>
                    ) : (
                      <>
                        <Plus size={15} /> Sumar al pedido
                      </>
                    )}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
