import React, { useCallback, useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, Loader2, X } from "lucide-react";
import { formatoDistancia } from "../hooks/useCercania";

CercaniaBoton.propTypes = {
  estado: PropTypes.string.isRequired,
  onPedir: PropTypes.func.isRequired,
  /** La sucursal más cercana con stock: { nombre, km } */
  masCercana: PropTypes.shape({ nombre: PropTypes.string, km: PropTypes.number }),
};

/* El cartel "Permitir / Bloquear" es del navegador y aparece una sola vez: si
   alguna vez se rechazó, ninguna página puede volver a mostrarlo. Por eso:
   1) antes de pedirlo se avisa con un cartel propio, así la persona sabe qué
      tocar cuando aparezca el del navegador;
   2) si ya estaba bloqueado (o lo rechaza), el cartel muestra los pasos para
      habilitarlo en ese celular y navegador puntual. */

function detectarDispositivo() {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  if (/Instagram|FBAN|FBAV|FB_IAB|Line\/|TikTok|musical_ly/i.test(ua)) return "app";
  const ios = /iPhone|iPad|iPod/i.test(ua);
  if (ios && /CriOS/i.test(ua)) return "iphone-chrome";
  if (ios) return "iphone-safari";
  if (/SamsungBrowser/i.test(ua)) return "samsung";
  if (/Android/i.test(ua)) return "android";
  return "compu";
}

const PASOS_BLOQUEADO = {
  app: {
    titulo: "Abrilo en el navegador",
    texto: "Estás viendo el catálogo dentro de otra app (Instagram, Facebook…), que no deja usar la ubicación.",
    pasos: [
      "Tocá ⋯ arriba a la derecha.",
      "Elegí «Abrir en el navegador» (o «Abrir en Safari / Chrome»).",
      "Ahí tocá de nuevo «Ver las sucursales más cercanas».",
    ],
  },
  "iphone-safari": {
    titulo: "Activá la ubicación en Safari",
    texto: "Tu iPhone tiene bloqueada la ubicación para esta página.",
    pasos: [
      "Tocá «aA» a la izquierda de la dirección de la página.",
      "Entrá a «Configuración del sitio web».",
      "En «Ubicación» elegí «Permitir».",
      "Si no aparece: Ajustes del iPhone → Privacidad y seguridad → Localización → prendela, y en «Sitios web de Safari» elegí «Al usar la app».",
    ],
  },
  "iphone-chrome": {
    titulo: "Activá la ubicación para Chrome",
    texto: "Tu iPhone no le deja a Chrome usar la ubicación.",
    pasos: [
      "Abrí Ajustes del iPhone.",
      "Privacidad y seguridad → Localización → prendela.",
      "Bajá hasta «Chrome» y elegí «Al usar la app».",
      "Volvé acá y tocá «Ya lo activé».",
    ],
  },
  samsung: {
    titulo: "Activá la ubicación",
    texto: "Tu celular tiene bloqueada la ubicación para esta página.",
    pasos: [
      "Bajá la barra de arriba del celular y prendé «Ubicación».",
      "Tocá el candado al lado de la dirección de la página.",
      "Permisos → Ubicación → Permitir.",
    ],
  },
  android: {
    titulo: "Activá la ubicación",
    texto: "Tu celular tiene bloqueada la ubicación para esta página.",
    pasos: [
      "Bajá la barra de arriba del celular y prendé «Ubicación».",
      "Tocá el ícono que está a la izquierda de la dirección de la página (candado o ajustes).",
      "Tocá «Permisos» → «Ubicación» y activala, o tocá «Restablecer permisos».",
    ],
  },
  compu: {
    titulo: "Activá la ubicación",
    texto: "Tu navegador tiene bloqueada la ubicación para esta página.",
    pasos: [
      "Hacé clic en el candado (o el ícono de ajustes) a la izquierda de la dirección.",
      "En «Ubicación» elegí «Permitir».",
      "Tocá «Ya lo activé».",
    ],
  },
};

const PASOS_ERROR = {
  titulo: "No pudimos encontrarte",
  texto: "El permiso está, pero el celular no nos pasó tu ubicación.",
  pasos: [
    "Revisá que la ubicación del celular esté prendida (bajá la barra de arriba).",
    "Tocá «Probar de nuevo».",
  ],
};

/** "granted" | "prompt" | "denied" | null si el navegador no lo informa */
async function estadoPermiso() {
  try {
    if (!navigator.permissions?.query) return null;
    const r = await navigator.permissions.query({ name: "geolocation" });
    return r.state;
  } catch {
    return null;
  }
}

/** Botón "Ver las más cercanas" arriba de la fila de sucursales. */
export default function CercaniaBoton({ estado, onPedir, masCercana }) {
  // null | "pre" (aviso antes del permiso) | "bloqueado" | "error"
  const [modal, setModal] = useState(null);
  const esperando = useRef(false);
  const cerrar = useCallback(() => setModal(null), []);

  const pedir = () => {
    esperando.current = true;
    setModal(null);
    onPedir(true);
  };

  const alTocar = async () => {
    const permiso = await estadoPermiso();
    if (permiso === "granted") return pedir();
    if (permiso === "denied") return setModal("bloqueado");
    setModal("pre");
  };

  // Si lo rechazan (o ya estaba bloqueado y el navegador no lo informó antes),
  // se abren los pasos para habilitarlo
  useEffect(() => {
    if (!esperando.current) return;
    if (estado === "denegado") setModal("bloqueado");
    else if (estado === "error") setModal("error");
    if (estado !== "pidiendo") esperando.current = false;
  }, [estado]);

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
  const fallo = estado === "denegado" || estado === "error";

  return (
    <div className="cerca-wrap">
      <button type="button" className="cerca-btn" onClick={alTocar} disabled={pidiendo}>
        {pidiendo ? (
          <Loader2 size={16} className="cerca-spin" aria-hidden="true" />
        ) : (
          <MapPin size={16} aria-hidden="true" />
        )}
        {pidiendo ? "Buscando tu ubicación…" : "Ver las sucursales más cercanas"}
      </button>
      {fallo && !modal && (
        <button
          type="button"
          className="cerca-ayuda"
          onClick={() => setModal(estado === "error" ? "error" : "bloqueado")}
        >
          ¿No funcionó? Ver cómo activar la ubicación
        </button>
      )}

      <AnimatePresence>
        {modal && (
          <CercaniaModal
            key="modal"
            modo={modal}
            onCerrar={cerrar}
            onContinuar={pedir}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function CercaniaModal({ modo, onCerrar, onContinuar }) {
  const ref = useRef(null);

  useEffect(() => {
    ref.current?.querySelector(".cerca-modal-ok")?.focus();
    const esc = (e) => e.key === "Escape" && onCerrar();
    document.addEventListener("keydown", esc);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = overflow;
    };
  }, [onCerrar]);

  const info =
    modo === "bloqueado"
      ? PASOS_BLOQUEADO[detectarDispositivo()]
      : modo === "error"
      ? PASOS_ERROR
      : null;

  return (
    <motion.div
      className="cerca-modal-fondo"
      onClick={onCerrar}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
    >
      <motion.div
        ref={ref}
        className="cerca-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cerca-modal-titulo"
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.98 }}
        transition={{ duration: 0.22, ease: [0.25, 0.1, 0.25, 1] }}
      >
        <button type="button" className="cerca-modal-x" onClick={onCerrar} aria-label="Cerrar">
          <X size={18} />
        </button>
        <span className="cerca-modal-icono" aria-hidden="true">
          <MapPin size={26} />
        </span>

        {modo === "pre" ? (
          <>
            <h2 id="cerca-modal-titulo">¿Te mostramos la sucursal más cercana?</h2>
            <p>
              Necesitamos tu ubicación. Al continuar, tu celular te va a preguntar:
              tocá <strong>«Permitir»</strong>.
            </p>
            <p className="cerca-modal-chico">
              Solo la usamos para calcular las distancias, no se guarda ni se envía.
            </p>
            <button type="button" className="cerca-modal-ok" onClick={onContinuar}>
              Continuar
            </button>
            <button type="button" className="cerca-modal-no" onClick={onCerrar}>
              Ahora no
            </button>
          </>
        ) : (
          <>
            <h2 id="cerca-modal-titulo">{info.titulo}</h2>
            <p>{info.texto}</p>
            <ol className="cerca-modal-pasos">
              {info.pasos.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ol>
            <button type="button" className="cerca-modal-ok" onClick={onContinuar}>
              {modo === "error" ? "Probar de nuevo" : "Ya lo activé, probar de nuevo"}
            </button>
            <button type="button" className="cerca-modal-no" onClick={onCerrar}>
              Cerrar
            </button>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}

CercaniaModal.propTypes = {
  modo: PropTypes.oneOf(["pre", "bloqueado", "error"]).isRequired,
  onCerrar: PropTypes.func.isRequired,
  onContinuar: PropTypes.func.isRequired,
};
