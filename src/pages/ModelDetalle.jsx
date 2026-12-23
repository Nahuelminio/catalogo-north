import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Check, Plus, Share2 } from "lucide-react";
import { api, buildPedidoUrl } from "../api/client";
import { FaWhatsapp } from "react-icons/fa";
import { SUCURSAL_WA_LINKS } from "../config";
import ModelImage from "../components/ModelImage";
import { claveGusto } from "../components/ModelCard";
import PedidoBarra from "../components/PedidoBarra";
import usePedido from "../hooks/usePedido";
import { splitModeloGusto } from "../utils/model";
import {
  MODEL_DESCRIPTIONS,
  MODEL_ALIASES,
  normKey,
  getModelSpecs,
  specChips,
} from "../data/modelDescriptions";
import "../css/Catalogo.css";
import "../css/ModelDetail.css";
import { conNombreCatalogo } from "../hooks/useSucursales";

const getCanonical = (name = "") =>
  MODEL_ALIASES[normKey(name)] || normKey(name);

const fromSlug = (slug = "") => slug.replace(/-/g, " ");

export default function ModelDetalle() {
  const { slug } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const passed = location.state || {};
  const canonical = passed.canonical || getCanonical(fromSlug(slug));
  const modelo = passed.modelo || canonical;
  // Nombre tal como viene del sistema: es la clave del pedido, igual que en
  // el catálogo (si se entra por link directo se toma de la API)
  const [modeloNombre, setModeloNombre] = useState(passed.modelo || canonical);

  const [sucursalId] = useState(
    passed.sucursalId || localStorage.getItem("sucursalId") || ""
  );
  const [sucursalName, setSucursalName] = useState(passed.sucursalName || "");
  const [sucursalPhone, setSucursalPhone] = useState(
    passed.sucursalPhone ? String(passed.sucursalPhone).replace(/[^\d]/g, "") : ""
  );
  const [gustos, setGustos] = useState(passed.gustos || []);
  const [puffs, setPuffs] = useState(passed.puffs || null);
  const [ml, setMl] = useState(passed.ml || null);
  const [loading, setLoading] = useState(false);

  // Actualizar title de la página
  useEffect(() => {
    document.title = `${modelo} — The North Shop`;
    return () => { document.title = "The North Shop — Catálogo de pods"; };
  }, [modelo]);

  // Si no vino info por state, la buscamos en la API
  useEffect(() => {
    if (gustos.length && (puffs || ml)) return;
    if (!sucursalId) return;
    setLoading(true);
    api
      .get("/public/productos", {
        params: { sucursal_id: sucursalId, inStock: 1 },
      })
      .then((r) => {
        const arr = Array.isArray(r.data) ? r.data : [];
        const items = arr.filter((p) => {
          const parts = String(p?.nombre || "").split(" - ");
          const mdl = parts[0]?.trim() ?? "";
          return getCanonical(mdl) === canonical;
        });

        // El gusto es el último tramo del nombre, no el segundo: en
        // "Elfbar BC15000 - 15.000 puffs - Sakura grape" el del medio son los
        // puffs, y así los chips salían todos con el mismo texto.
        const sabores = items.map((p) => ({
          id: p.id,
          gusto: splitModeloGusto(p.nombre).gusto || "Sin gusto",
        }));

        const detectPuffs = () => {
          for (const it of items) {
            const m = String(it.nombre).match(/\b(\d{2,3})\s?k\b|(\d{4,6})\s*puffs\b/i);
            if (m) return m[1] ? parseInt(m[1], 10) * 1000 : parseInt(m[2], 10);
          }
          return null;
        };
        const detectMl = () => {
          for (const it of items) {
            const m = String(it.nombre).match(/(\d{1,3})\s*ml\b/i);
            if (m) return parseInt(m[1], 10);
          }
          return null;
        };

        setGustos(sabores.sort((a, b) => a.gusto.localeCompare(b.gusto)));
        if (!passed.modelo && items[0]) setModeloNombre(splitModeloGusto(items[0].nombre).modelo);
        setPuffs((prev) => prev || detectPuffs());
        setMl((prev) => prev || detectMl());
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [canonical, sucursalId, gustos.length, puffs, ml]);

  // Buscar nombre y teléfono de sucursal si faltan
  useEffect(() => {
    // Con link directo en el mapa no hace falta el teléfono, pero el nombre
    // sí: va en el mensaje del pedido
    const tieneLink = Boolean(SUCURSAL_WA_LINKS[String(sucursalId)]);
    if (!sucursalId || (sucursalName && (sucursalPhone || tieneLink))) return;
    api.get("/public/sucursales").then((r) => {
      const list = (Array.isArray(r.data) ? r.data : []).map(conNombreCatalogo);
      const s = list.find((x) => String(x.id) === String(sucursalId));
      if (s) {
        if (!sucursalName) setSucursalName(s.apodo || s.nombre || "");
        if (!sucursalPhone && s.telefono)
          setSucursalPhone(String(s.telefono).replace(/[^\d]/g, ""));
      }
    }).catch(() => {});
  }, [sucursalId, sucursalName, sucursalPhone]);

  // ====== Pedido: el mismo del catálogo (guardado por sucursal) ======
  const [pedido, setPedido] = usePedido(sucursalId);
  const elegidos = new Set(pedido.map((i) => i.clave));
  const togglePedido = (item) =>
    setPedido((p) =>
      p.some((i) => i.clave === item.clave)
        ? p.filter((i) => i.clave !== item.clave)
        : [...p, { ...item, cant: 1 }]
    );
  const cambiarCantidad = (clave, cant) =>
    setPedido((p) =>
      cant <= 0 ? p.filter((i) => i.clave !== clave) : p.map((i) => (i.clave === clave ? { ...i, cant } : i))
    );
  const urlPedido = pedido.length
    ? buildPedidoUrl({ items: pedido, sucursal: sucursalName, sucursalId, phone: sucursalPhone })
    : "";

  const desc = MODEL_DESCRIPTIONS[canonical] || null;
  const specs = getModelSpecs(canonical);
  const chips = specChips(specs);

  const handleShare = () => {
    const text = puffs
      ? `${modelo} · ${puffs.toLocaleString("es-AR")} puffs`
      : modelo;
    if (navigator.share) {
      navigator.share({ title: `${modelo} — The North Shop`, text, url: window.location.href }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(window.location.href).catch(() => {});
    }
  };

  const fadeUp = (delay = 0) => ({
    initial: { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.38, ease: "easeOut", delay },
  });

  return (
    <main className="catalogo">
      <div className="container">

        {/* Topbar */}
        <div className="detail-topbar">
          <button className="chip back-btn" onClick={() => navigate(-1)}>← Volver</button>
          <button className="chip share-btn" onClick={handleShare} aria-label="Compartir modelo">
            <Share2 size={14} />
            <span>Compartir</span>
          </button>
        </div>

        {/* Hero card: imagen + info */}
        <motion.div className="detail-card" {...fadeUp(0)}>

          {/* Imagen */}
          <motion.div
            className="detail-image-wrap"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, ease: [0.25, 0.1, 0.25, 1] }}
          >
            <div className="detail-img-box">
              <ModelImage modelo={modelo} />
            </div>
          </motion.div>

          {/* Info */}
          <div className="detail-info">
            <motion.h1 className="detail-model-name" {...fadeUp(0.08)}>
              {modelo}
            </motion.h1>

            <motion.div className="detail-spec-row" {...fadeUp(0.14)}>
              {puffs && (
                <span className="detail-spec-pill">
                  {puffs.toLocaleString("es-AR")} puffs
                </span>
              )}
              {ml && (
                <span className="detail-spec-pill">{ml} ml</span>
              )}
              {sucursalName && (
                <span className="detail-sucursal-pill">{sucursalName}</span>
              )}
            </motion.div>

            {chips.length > 0 && (
              <motion.div className="detail-chips" {...fadeUp(0.2)}>
                {chips.map((c) => (
                  <span className="badge" key={c}>{c}</span>
                ))}
              </motion.div>
            )}

            {desc && (
              <motion.p className="detail-desc" {...fadeUp(0.24)}>
                {desc}
              </motion.p>
            )}
          </div>
        </motion.div>

        {/* Sección gustos */}
        <motion.div className="detail-flavors-section" {...fadeUp(0.18)}>
          <p className="detail-flavors-header">
            Gustos disponibles
            {gustos.length > 0 && (
              <span className="detail-flavor-count">{gustos.length}</span>
            )}
          </p>

          {gustos.length > 0 && (
            <p className="flavors-title detail-flavors-hint">
              <FaWhatsapp aria-hidden="true" />
              Elegí los gustos y pedilos por WhatsApp
            </p>
          )}
          {loading ? (
            <div className="sk" style={{ height: 44 }} />
          ) : gustos.length ? (
            <ul className="flavor-list">
              {gustos.map((g, i) => (
                <motion.li
                  className="flavor-item"
                  key={g.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: 0.22 + i * 0.04 }}
                >
                  {(() => {
                    const clave = claveGusto(modeloNombre, g.gusto);
                    const elegido = elegidos.has(clave);
                    return (
                      <button
                        type="button"
                        className={`flavor-link detail-flavor-btn${elegido ? " is-elegido" : ""}`}
                        aria-pressed={elegido}
                        onClick={() =>
                          togglePedido({ clave, modelo: modeloNombre, gusto: g.gusto, puffs })
                        }
                      >
                        {elegido ? (
                          <Check size={15} className="flavor-ico" aria-hidden="true" />
                        ) : (
                          <Plus size={15} className="flavor-ico" aria-hidden="true" />
                        )}
                        {g.gusto}
                      </button>
                    );
                  })()}
                </motion.li>
              ))}
            </ul>
          ) : (
            <p className="sub" style={{ margin: 0 }}>Sin datos de sabores para esta sucursal.</p>
          )}
        </motion.div>

      </div>

      <PedidoBarra
        items={pedido}
        sucursalName={sucursalName}
        urlWhatsApp={urlPedido}
        onCantidad={cambiarCantidad}
        onVaciar={() => setPedido([])}
      />
    </main>
  );
}

ModelDetalle.propTypes = {
  // sin props propias — todo viene de useParams y location.state
};
