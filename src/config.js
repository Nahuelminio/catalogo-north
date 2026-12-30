// src/config.js — única fuente de verdad para variables de entorno y constantes globales

export const API_BASE = (
  process.env.REACT_APP_API_URL || "http://localhost:3000"
).replace(/\/+$/, "");

// Número central (fallback). Formato: solo dígitos con código de país.
export const WA_PHONE = (
  process.env.REACT_APP_WA_PHONE || "5493764202408"
).replace(/[^\d]/g, "");

// Sucursales que no se muestran en el catálogo principal por ahora
// (4 = Villa Cabello, 13 = Zoe Tec). Para volver a mostrarlas, sacarlas de acá.
export const SUCURSALES_OCULTAS = ["4", "13"];

// Sucursal con la que se abre el catálogo la primera vez que alguien entra
// (después se recuerda la que eligió). 7 = North Central, la de más variedad.
export const SUCURSAL_INICIAL = "7";

// Nombre que se muestra en el catálogo cuando no coincide con el apodo
// cargado en el sistema de stock (id → nombre).
export const SUCURSAL_NOMBRES = {
  "3": "North Punto #2", // en el sistema tiene el apodo "North Shop"
};

// Links de WhatsApp por sucursal — número directo con mensaje pre-llenado.
// Formato: wa.me/NÚMERO (solo dígitos, con código de país).
export const SUCURSAL_WA_LINKS = {
  "1":  "https://wa.me/5493764939556",  // Itaembe Guazú
  "2":  "https://wa.me/5493764185019",  // Santo Tomé
  "3":  "https://wa.me/5493764757290",  // Casa Martín
  "4":  "https://wa.me/5493764830712",  // Villa Cabello
  "5":  "https://wa.me/5493764170673",  // Santa Ana
  "6":  "https://wa.me/5493764298148",  // Brickell
  "7":  "https://wa.me/5493764202408",  // Central
  "8":  "https://wa.me/5493764202408",  // Brooklyn Barra Patio
  "9":  "https://wa.me/5493764202408",  // Brooklyn Barra Pista
  // Fagu Drink Bar está dentro de Itaembé Guazú y atiende por ese mismo número
  "10": "https://wa.me/5493764939556",  // Fagu Drink Bar (ex Maluh)
  "11": "https://wa.me/5493764357807",  // Garupa
  "13": "https://wa.me/5493764653102",  // Zoe Tec
  "14": "https://wa.me/5493764103171",  // North Punto #9 (Chacabuco 5742)
  "15": "https://wa.me/5493764637342",  // Matti Segovia Barber
  "16": "https://wa.me/5493764905547",  // Weekend Bebidas
  "17": "https://wa.me/5493765482067",  // Itaembe Guazú Punto 2
  "18": "https://wa.me/5493764154667",  // Itaembe Mini
};

// Ubicación de cada sucursal, para ordenarlas por cercanía cuando el cliente
// comparte su ubicación. Las que no están acá se muestran al final, sin
// distancia. Las de localidades y barrios usan el centro del lugar (alcanza
// para saber cuál queda más cerca); las de Posadas centro van con la
// dirección exacta cuando la tengamos.
export const SUCURSAL_COORDS = {
  "1":  { lat: -27.4057, lng: -55.9927 }, // Itaembé Guazú (barrio)
  "10": { lat: -27.4057, lng: -55.9927 }, // Fagu Drink Bar (dentro de Itaembé Guazú)
  "17": { lat: -27.4055, lng: -55.9961 }, // Itaembé Guazú Punto 2 (Av. Los Coatíes)
  "18": { lat: -27.4117, lng: -55.9563 }, // Itaembé Miní (barrio)
  "11": { lat: -27.4786, lng: -55.8333 }, // Garupá (localidad)
  "5":  { lat: -27.3697, lng: -55.5810 }, // Santa Ana (localidad)
  "2":  { lat: -28.5568, lng: -56.0540 }, // Santo Tomé, Corrientes (localidad)
  "7":  { lat: -27.3617, lng: -55.9050 }, // North Central: Brasil 2951, entre Av. Lavalle y Derqui
  "16": { lat: -27.3693, lng: -55.8960 }, // Weekend Bebidas: San Lorenzo 2079 (Google Maps)
  "14": { lat: -27.3838, lng: -55.9345 }, // North Punto #9: Av. Chacabuco 5742
  "3":  { lat: -27.3784, lng: -55.9221 }, // North Punto #2 (apodo "North Shop"): Av. Almirante Brown y Las Heras
  "15": { lat: -27.3584, lng: -55.9191 }, // Matti Segovia Barber: Av. Urquiza y Av. Las Heras
};

// Encabezado de la fila de promos. Cambiá el texto según la temporada
// (o poné titulo: "Promos" y emoji: "" cuando no haya una fecha especial).
export const PROMOS_BANNER = {
  emoji: "🥂",
  // Foto que asoma a la derecha (en public/). Vacío = sin foto, solo el emoji.
  // La de Navidad era "/img/promos/papa-noel.webp".
  imagen: "/img/promos/anio-nuevo.webp",
  // "dorado" = bordes y textos dorados (fin de año). Vacío = rojo de siempre.
  tema: "dorado",
  titulo: "Promos de Fin de Año",
  sub: "Combos especiales para cerrar el año",
};

// Regalo que viene con cada promo (aparece en la sección de promos y en el
// mensaje de WhatsApp). Pasada la fecha "hasta" se oculta solo. null = sin regalo.
export const REGALO_PROMOS = {
  titulo: "Entrada de regalo para Misión Navidad",
  sub: "Con cada promo · Fiesta 24/12",
  etiqueta: "+ Entrada",
  mensaje: "entrada de regalo para Misión Navidad",
  imagen: "/img/promos/mision-navidad-mini.webp",
  hasta: "2026-12-25T06:00:00-03:00",
};
