import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import "../css/Catalogo.css";
import "../css/Shishas.css";
import ToolbarChips from "../components/ToolbarChips";
import ModelCard, { claveGusto } from "../components/ModelCard";
import OtrasSucursales from "../components/OtrasSucursales";
import FiltrosChips from "../components/FiltrosChips";
import PedidoBarra from "../components/PedidoBarra";
import PromosFila, { PromosBanner, clavePromo, regaloActivo } from "../components/PromosFila";
import usePromos, { formatoPrecio } from "../hooks/usePromos";
import SkeletonCard from "../components/SkeletonCard";
import SearchBar from "../components/SearchBar";
import AvisoEventos from "../components/AvisoEventos";
import ProgressBar from "../components/ProgressBar";
import useSucursales from "../hooks/useSucursales";
import useProductos from "../hooks/useProductos";
import useStockGlobal from "../hooks/useStockGlobal";
import usePedido from "../hooks/usePedido";
import { buildPedidoUrl } from "../api/client";
import { categoriaGrupo, coincideTexto, normalizar, terminosBusqueda } from "../utils/model";
import useCercania, { distanciaKm } from "../hooks/useCercania";
import CercaniaBoton from "../components/CercaniaBoton";
import { SUCURSAL_COORDS } from "../config";

const SKELETON_COUNT = 6;
const fade   = { initial: { opacity: 0 }, animate: { opacity: 1 } };

// Entrada de la página: todo aparece junto, una parte detrás de la otra
const entrada = { oculto: {}, visible: { transition: { staggerChildren: 0.07 } } };
const parte = {
  oculto: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.25, 0.1, 0.25, 1] } },
};
// Si el servidor tarda (Render dormido), no se deja la pantalla en espera
const ESPERA_MAXIMA_MS = 6000;
// La animación de entrada y el esqueleto son solo la primera vez: al volver
// de la ficha de un modelo el catálogo aparece al instante
let yaSeMostro = false;
// Tarjeta a la que hay que volver después de ver la ficha de un modelo
let volverPendiente = null;

/** Esqueleto de toda la página mientras llegan el stock y las promos. */
function PaginaCargando({ fija }) {
  return (
    <div className="container pagina-cargando" aria-busy="true" aria-label="Cargando catálogo">
      <div className="sk sk-banner" />
      <div className="sk" style={{ height: 34, width: "45%", marginBottom: 10 }} />
      <div className="sk" style={{ height: 14, width: "70%", marginBottom: 20 }} />
      {!fija && (
        <div className="sk-chips">
          {[96, 120, 88, 110].map((w, i) => (
            <div key={i} className="sk sk-chip" style={{ width: w }} />
          ))}
        </div>
      )}
      <div className="sk" style={{ height: 46, borderRadius: 12, marginBottom: 16 }} />
      {Array.from({ length: 4 }).map((_, i) => (
        <SkeletonCard key={i} compact />
      ))}
    </div>
  );
}

/**
 * @param {string} [fija] Slug o id de sucursal. Viene de /punto/:slug, el link
 *   del QR de cada punto: muestra solo ese stock y no deja cambiar de sucursal.
 */
export default function Catalogo({ fija }) {
  const {
    sucursales,
    sucursalId,
    setSucursalId,
    sucursalName,
    sucursalPhone,
    noEncontrada,
    error: sucError,
  } = useSucursales(fija);

  useEffect(() => {
    document.title =
      fija && sucursalName
        ? `${sucursalName} — The North Shop`
        : "The North Shop — Catálogo de pods";
  }, [fija, sucursalName]);
  const { grupos, loading, errorMsg, listo: productosListos } = useProductos(sucursalId);
  // Stock de todas las sucursales: apaga las vacías y dice dónde más hay algo.
  // En el link de un punto no se manda a otros locales: no hace falta.
  const stock = useStockGlobal(sucursales, !fija);
  const sinStock = stock.sinStock;

  // Ordenar por cercanía si el cliente comparte su ubicación
  const cercania = useCercania();
  const distancias = useMemo(() => {
    const m = new Map();
    if (!cercania.posicion) return m;
    for (const s of sucursales) {
      const c = SUCURSAL_COORDS[String(s.id)];
      if (c) m.set(String(s.id), distanciaKm(cercania.posicion, c));
    }
    return m;
  }, [sucursales, cercania.posicion]);

  const sucursalesOrdenadas = useMemo(() => {
    if (!distancias.size) return sucursales;
    // Las que tienen ubicación por distancia; las demás al final, como estaban
    const d = (s) => distancias.get(String(s.id)) ?? Infinity;
    return [...sucursales].sort((a, b) => d(a) - d(b));
  }, [sucursales, distancias]);

  const masCercana = useMemo(() => {
    const s = sucursalesOrdenadas.find(
      (x) => distancias.has(String(x.id)) && !sinStock.has(String(x.id))
    );
    return s ? { id: String(s.id), nombre: s.nombre, km: distancias.get(String(s.id)) } : null;
  }, [sucursalesOrdenadas, distancias, sinStock]);

  // Al tocar el botón se abre sola la más cercana con stock. Si el permiso ya
  // estaba dado de antes, solo se reordena: no se le cambia la que eligió.
  const masCercanaId = masCercana?.id;
  useEffect(() => {
    if (fija || !cercania.pedidaPorToque || !masCercanaId) return;
    setSucursalId(masCercanaId);
  }, [fija, cercania.pedidaPorToque, masCercanaId]); // eslint-disable-line react-hooks/exhaustive-deps

  const [query, setQuery] = useState("");
  const [filtro, setFiltro] = useState("todos");
  // Al cambiar de sucursal desde "¿dónde hay?" se conserva lo que buscaba
  const mantenerBusqueda = useRef(false);

  useEffect(() => {
    if (mantenerBusqueda.current) mantenerBusqueda.current = false;
    else setQuery("");
  }, [sucursalId]);

  const irA = useCallback(
    (id) => {
      mantenerBusqueda.current = true;
      setSucursalId(id);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [setSucursalId]
  );

  // Cantidad de modelos por categoría, para los filtros rápidos
  const conteoCategorias = useMemo(() => {
    const m = new Map();
    for (const g of grupos) {
      const c = categoriaGrupo(g);
      m.set(c, (m.get(c) || 0) + 1);
    }
    return m;
  }, [grupos]);

  // Si en la nueva sucursal no hay de ese tipo, se vuelve a "Todos"
  useEffect(() => {
    if (filtro !== "todos" && grupos.length && !conteoCategorias.get(filtro)) setFiltro("todos");
  }, [conteoCategorias, filtro, grupos.length]);

  // Sin tildes ni mayúsculas, y en español también: "sandía" encuentra
  // "Watermelon ice"
  const q = normalizar(query.trim());
  const terminos = useMemo(() => terminosBusqueda(query), [query]);
  const filtered = useMemo(() => {
    return grupos.filter(
      (g) =>
        (filtro === "todos" || categoriaGrupo(g) === filtro) &&
        (!q ||
          coincideTexto(g.modelo, terminos) ||
          g.gustos?.some((gust) => coincideTexto(gust.gusto, terminos)))
    );
  }, [grupos, q, terminos, filtro]);

  // Otras sucursales (ids) → [{ id, nombre, km }] sin la actual ni las
  // vacías, de la más cercana a la más lejana (o por nombre si no hay ubicación)
  const aSucursales = useCallback(
    (ids) =>
      ids
        .filter((id) => id !== String(sucursalId))
        .map((id) => {
          const s = sucursales.find((x) => String(x.id) === id);
          return s ? { id, nombre: s.nombre, km: distancias.get(id) } : null;
        })
        .filter(Boolean)
        .sort(
          (a, b) =>
            (a.km ?? Infinity) - (b.km ?? Infinity) || a.nombre.localeCompare(b.nombre)
        ),
    [sucursales, sucursalId, distancias]
  );

  // Sin resultados acá: en qué otras sucursales sí hay lo que busca
  const dondeHayBusqueda = useMemo(
    () => (q && stock.listo ? aSucursales([...stock.buscar(q).keys()]) : []),
    [q, stock, aSucursales]
  );

  // Sucursal vacía: las que sí tienen stock
  const conStock = useMemo(
    () =>
      stock.listo
        ? aSucursales(sucursales.map((s) => String(s.id)).filter((id) => !sinStock.has(id)))
        : [],
    [stock.listo, sucursales, sinStock, aSucursales]
  );

  // ====== Volver de la ficha de un modelo ======
  // Antes de ir a la ficha se anota la tarjeta; al volver arranca abierta y
  // la página se ubica ahí, en vez de quedar arriba de todo
  const [volverA] = useState(() => {
    const v = volverPendiente;
    // React puede montar el catálogo dos veces seguidas al volver: la marca
    // sigue valiendo un momento después de usada, para las dos
    if (!v || (v.usadaEn && Date.now() - v.usadaEn > 2000)) return null;
    return v;
  });
  const anotarVolver = useCallback(
    (modelo) => {
      volverPendiente = { sucursalId: String(sucursalId), modelo, usadaEn: 0 };
    },
    [sucursalId]
  );
  const volverAca = (modelo) =>
    Boolean(volverA) && volverA.modelo === modelo && volverA.sucursalId === String(sucursalId);
  const yaVolvio = useRef(false);

  // ====== Pedido: varios gustos en un solo mensaje de WhatsApp ======
  // Es por sucursal (cada una tiene su número) y queda guardado en el celular
  const [pedido, setPedido] = usePedido(sucursalId);

  const elegidos = useMemo(() => new Set(pedido.map((i) => i.clave)), [pedido]);

  const toggleGusto = useCallback((item) => {
    setPedido((p) =>
      p.some((i) => i.clave === item.clave)
        ? p.filter((i) => i.clave !== item.clave)
        : [...p, { ...item, cant: 1 }]
    );
  }, [setPedido]);

  const { promos, activas: promosActivas, conPromo, listo: promosListas } = usePromos(sucursalId);

  // La primera vez la página se muestra entera de una vez (stock + promos),
  // con una animación, en vez de ir apareciendo de a pedazos
  const [paginaLista, setPaginaLista] = useState(yaSeMostro);
  const animarEntrada = useRef(!yaSeMostro);
  useEffect(() => {
    if (paginaLista) yaSeMostro = true;
  }, [paginaLista]);
  const hayError = Boolean(noEncontrada || sucError || errorMsg);
  useEffect(() => {
    if ((productosListos && promosListas) || hayError) setPaginaLista(true);
  }, [productosListos, promosListas, hayError]);
  useEffect(() => {
    const t = setTimeout(() => setPaginaLista(true), ESPERA_MAXIMA_MS);
    return () => clearTimeout(t);
  }, []);

  // Al volver de la ficha, ubicar la tarjeta del modelo que se estaba viendo
  useEffect(() => {
    if (yaVolvio.current || !volverA || !paginaLista || !grupos.length) return;
    if (volverA.sucursalId !== String(sucursalId)) return;
    yaVolvio.current = true;
    if (volverPendiente && !volverPendiente.usadaEn) volverPendiente.usadaEn = Date.now();
    const el = [...document.querySelectorAll(".mc-list [data-modelo]")].find(
      (x) => x.dataset.modelo === volverA.modelo
    );
    if (el) requestAnimationFrame(() => el.scrollIntoView({ block: "start" }));
  }, [volverA, paginaLista, grupos.length, sucursalId]);

  // Si algo del pedido guardado ya no está (gusto sin stock o promo
  // terminada), se saca para no pedir lo que no hay
  useEffect(() => {
    if (!productosListos || !promosListas || !pedido.length) return;
    const hay = new Set();
    for (const g of grupos) for (const gu of g.gustos || []) hay.add(claveGusto(g.modelo, gu.gusto));
    for (const p of promos) hay.add(clavePromo(p.id));
    if (pedido.some((i) => !hay.has(i.clave))) setPedido((p) => p.filter((i) => hay.has(i.clave)));
  }, [productosListos, promosListas, grupos, promos, pedido, setPedido]);

  // En una sucursal sin combos, el banner ofrece las que sí tienen
  // (la más cercana primero). En el link de un punto no se manda a otro lado.
  const otrasConPromo = useMemo(
    () =>
      fija
        ? []
        : aSucursales([...conPromo.keys()]).map((s) => ({ ...s, cant: conPromo.get(s.id) })),
    [fija, conPromo, aSucursales]
  );
  const togglePromo = useCallback(
    (p) =>
      toggleGusto({
        clave: clavePromo(p.id),
        modelo: `Promo · ${formatoPrecio(p.precio)}`,
        gusto: p.titulo,
        linea:
          `Promo ${p.titulo} (${formatoPrecio(p.precio)})` +
          (regaloActivo() ? ` + ${regaloActivo().mensaje}` : ""),
      }),
    [toggleGusto]
  );

  const cambiarCantidad = useCallback((clave, cant) => {
    setPedido((p) =>
      cant <= 0 ? p.filter((i) => i.clave !== clave) : p.map((i) => (i.clave === clave ? { ...i, cant } : i))
    );
  }, [setPedido]);

  const urlPedido = useMemo(
    () =>
      pedido.length
        ? buildPedidoUrl({
            items: pedido,
            sucursal: sucursalName,
            sucursalId,
            phone: sucursalPhone,
          })
        : "",
    [pedido, sucursalName, sucursalId, sucursalPhone]
  );

  // Si lo que se buscó es un gusto, la tarjeta se abre sola para mostrarlo
  const coincideGusto = (g) =>
    Boolean(q) && g.gustos?.some((gust) => coincideTexto(gust.gusto, terminos));

  return (
    <main className="catalogo">
      <ProgressBar loading={loading || !paginaLista} />
      {!paginaLista ? (
        <PaginaCargando fija={fija} />
      ) : (
      <motion.div
        className="container"
        variants={entrada}
        initial={animarEntrada.current ? "oculto" : false}
        animate="visible"
      >
        {/* Banner de temporada arriba de todo, en cualquier sucursal (en el
            link de un punto, solo si ese punto tiene combos) */}
        <motion.div variants={parte}>
          <PromosBanner
            promos={promosActivas}
            enEsta={promos.length}
            otras={otrasConPromo}
            onElegir={fija ? undefined : irA}
          />
        </motion.div>

        <motion.h1 className="page-title" variants={parte}>
          {fija ? sucursalName || "Catálogo" : "Catálogo"}
        </motion.h1>
        <motion.p className="page-sub" variants={parte}>
          {fija
            ? "Lo que hay disponible en este punto ahora."
            : "Elegí la sucursal para ver disponibilidad por modelo."}
        </motion.p>

        {/* En el link de un punto no se ofrece cambiar de sucursal ni se
            mandan a otros lados: el QR está pegado en ese local. */}
        {!fija && (
          <motion.div variants={parte}>
            {/* Los días que estamos en una fiesta, arriba de todo */}
            <AvisoEventos />

            <CercaniaBoton
              estado={cercania.estado}
              onPedir={cercania.pedir}
              masCercana={masCercana}
            />

            <ToolbarChips
              sucursales={sucursalesOrdenadas}
              distancias={distancias}
              sucursalId={sucursalId}
              onSelect={setSucursalId}
              sinStock={sinStock}
            />
          </motion.div>
        )}

        {noEncontrada && (
          <p className="msg">Este punto de venta no existe o ya no está activo.</p>
        )}

        {sucursalId && !loading && grupos.length > 0 && (
          <motion.div variants={parte}>
            {/* Combos de la sucursal elegida */}
            {/* Mientras se busca no van: los resultados quedan más arriba */}
            {!q && <PromosFila promos={promos} elegidos={elegidos} onToggle={togglePromo} />}
            <SearchBar value={query} onChange={setQuery} />
            <FiltrosChips conteo={conteoCategorias} valor={filtro} onCambiar={setFiltro} />
          </motion.div>
        )}

        {(sucError || errorMsg) && (
          <p className="msg">{sucError || errorMsg}</p>
        )}

        <motion.div variants={parte}>
        <AnimatePresence mode="wait">
          {!sucursalId && fija ? (
            // Todavía resolviendo el punto, o no existe (el aviso va arriba)
            noEncontrada ? null : <SkeletonCard key="resolviendo" compact />
          ) : !sucursalId && !loading ? (
            <motion.p
              key="hint"
              className="msg sub"
              {...fade}
              transition={{ duration: 0.25 }}
            >
              Elegí una sucursal para ver el catálogo.
            </motion.p>
          ) : loading ? (
            <motion.section
              key="skeletons"
              aria-busy="true"
              aria-live="polite"
              aria-label="Cargando catálogo"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
                <SkeletonCard key={i} compact />
              ))}
            </motion.section>
          ) : filtered.length === 0 && query ? (
            <motion.div
              key="no-results"
              className="no-results"
              {...fade}
              transition={{ duration: 0.25 }}
            >
              <span className="no-results-icon">🔍</span>
              <p>
                {filtro !== "todos" ? "Con ese filtro no hay" : "No hay"} resultados para{" "}
                <strong>"{query}"</strong>
                {sucursalName ? ` en ${sucursalName}` : ""}.
              </p>
              {filtro !== "todos" && (
                <button type="button" className="link-btn" onClick={() => setFiltro("todos")}>
                  Buscar en todos los tipos
                </button>
              )}
              {!fija && (
                <OtrasSucursales
                  sucursales={dondeHayBusqueda}
                  onElegir={irA}
                  titulo="Pero hay en:"
                />
              )}
            </motion.div>
          ) : grupos.length === 0 ? (
            <motion.div
              key="empty"
              className="no-results"
              {...fade}
              transition={{ duration: 0.25 }}
            >
              <span className="no-results-icon">📦</span>
              <p>Sin stock en esta sucursal por el momento.</p>
              {!fija && (
                <OtrasSucursales
                  sucursales={conStock}
                  onElegir={irA}
                  titulo="Mirá en otra sucursal:"
                />
              )}
            </motion.div>
          ) : (
            <motion.section
              key={`cards-${sucursalId}`}
              className="mc-list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              {filtered.map((g, i) => (
                <ModelCard
                  key={`${g.modelo}-${g.puffs || g.ml || "na"}`}
                  grupo={g}
                  sucursalName={sucursalName}
                  sucursalId={sucursalId}
                  sucursalPhone={sucursalPhone}
                  index={i}
                  forzarAbierta={coincideGusto(g)}
                  resaltar={q}
                  elegidos={elegidos}
                  onToggleGusto={toggleGusto}
                  tambienEn={fija ? undefined : aSucursales(stock.dondeModelo(g.modelo))}
                  onIrA={irA}
                  abiertaInicial={volverAca(g.modelo)}
                  onVerFicha={anotarVolver}
                />
              ))}
            </motion.section>
          )}
        </AnimatePresence>
        </motion.div>
      </motion.div>
      )}

      <PedidoBarra
        items={pedido}
        sucursalName={sucursalName}
        urlWhatsApp={urlPedido}
        onCantidad={cambiarCantidad}
        onVaciar={() => setPedido([])}
      />

      {/* La carta del bar vive en su propia página, para poder pegar el QR
          en las mesas; acá va el acceso desde el catálogo principal. */}
      {!fija && (
      <Link to="/shishas" className="sh-banner">
        <img src="/img/logo/logoFagu.png" alt="" aria-hidden="true" />
        <div>
          <p className="sh-banner-kicker">Fagu Drink Bar</p>
          <p className="sh-banner-title">Shishas Árabes</p>
          <p className="sh-banner-sub">
            Mirá la carta de sabores y los precios del armado y la recarga.
          </p>
        </div>
      </Link>
      )}
    </main>
  );
}
