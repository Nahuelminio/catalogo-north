// src/utils/model.js
import { MODEL_DESCRIPTIONS } from "../data/modelDescriptions";

export const normKey = (s = "") => s.toLowerCase().replace(/\s+/g, " ").trim();

export const MODEL_ALIASES = {
  "elfbar king": "elfbar ice king 40000",
  "Ignite V80 New Edition": "Ignite v80",
  "Ignite V80 New Edition Blue": "Ignite v80",
  "ice king 40000": "elfbar ice king 40000",
  mt35000: "lost mary mt35000",
  "mt35000 turbo": "lost mary mt35000 turbo",
};

export const getCanonical = (name = "") =>
  MODEL_ALIASES[normKey(name)] || normKey(name);

export const toSlug = (s = "") =>
  normKey(s)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export function getModelDesc(name = "") {
  const canonical = getCanonical(name);
  return MODEL_DESCRIPTIONS?.[canonical] || null;
}

// Nombre con el que se muestra un modelo cuando en el sistema está cargado
// distinto (clave en minúsculas). La foto sale de este nombre.
const NOMBRES_MODELO = {
  "dinner lady": "Dinner Lady 50K",
};

const esPuffs = (x) => /\d\s*(puffs?|k)\b/i.test(x);

/**
 * "Elfbar BC15000 - 15.000 puffs - Sakura grape" → modelo + gusto (el último
 * tramo). Los de doble gusto vienen con dos tramos después de los puffs
 * ("Dinner Lady - 50.000 puffs - Berry candy - Blue gummy ice"): van los dos
 * juntos, "Berry candy / Blue gummy ice".
 */
export function splitModeloGusto(nombre = "") {
  const parts = String(nombre)
    .split(" - ")
    .map((x) => x.trim())
    .filter(Boolean);
  const modelo = NOMBRES_MODELO[normKey(parts[0] || "")] || parts[0] || "";
  if (parts.length <= 1) return { modelo, gusto: "" };
  const doble = parts.length === 4 && esPuffs(parts[1]);
  const gusto = doble ? `${parts[2]} / ${parts[3]}` : parts[parts.length - 1];
  return { modelo, gusto };
}

export function extractPuffs(str = "") {
  const s = String(str).toLowerCase();
  const mK = s.match(/(\d{2,3})\s*k\b/);
  if (mK) return parseInt(mK[1], 10) * 1000;
  const mP = s.match(/(\d{1,3}(?:[.\s]\d{3})+|\d{4,6})\s*puffs?\b/);
  if (mP) return parseInt(mP[1].replace(/[^\d]/g, ""), 10);
  const mN = s.match(/\b(\d{4,6})\b/);
  if (mN) return parseInt(mN[1], 10);
  return null;
}

export function extractMl(str = "") {
  const s = String(str).toLowerCase();
  const m = s.match(/(\d{1,3})\s*m[l]\b/);
  return m ? parseInt(m[1], 10) : null;
}

export const isAccesorioModelo = (modelo = "") =>
  /bateri(a|á)|battery|cargador|charger|mod\b|box\s*mod|dispositivo|kit\b|accesori/i.test(
    modelo,
  );

/**
 * Categoría de un modelo para los filtros rápidos del catálogo.
 * @returns {"liquido"|"accesorio"|"p20"|"p40"|"p40mas"|"otro"}
 */
export function categoriaGrupo({ modelo, puffs, ml }) {
  if (ml) return "liquido";
  if (isAccesorioModelo(modelo)) return "accesorio";
  if (!puffs) return "otro";
  if (puffs <= 20000) return "p20";
  if (puffs <= 40000) return "p40";
  return "p40mas";
}

export const FILTROS = [
  { id: "todos",     label: "Todos" },
  { id: "p20",       label: "Hasta 20k puffs" },
  { id: "p40",       label: "20k a 40k" },
  { id: "p40mas",    label: "Más de 40k" },
  { id: "liquido",   label: "Líquidos" },
  { id: "accesorio", label: "Accesorios" },
];

/** Para comparar textos sin importar mayúsculas ni tildes: "Limón" → "limon". */
export const normalizar = (s = "") =>
  String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/**
 * Los gustos están cargados en inglés ("Watermelon ice"). Así, buscar en
 * español también los encuentra: "sandía" → watermelon, "frutilla" → strawberry.
 * Claves sin tildes y en minúscula.
 */
const SINONIMOS = {
  sandia: ["watermelon"],
  frutilla: ["strawberry", "straw"],
  fresa: ["strawberry", "straw"],
  uva: ["grape"],
  menta: ["mint", "menthol"],
  mentol: ["menthol", "mint"],
  hielo: ["ice", "icy", "frost", "frozen"],
  helado: ["ice", "icy", "frozen"],
  durazno: ["peach"],
  melocoton: ["peach"],
  anana: ["pineapple"],
  pina: ["pineapple"],
  manzana: ["apple"],
  naranja: ["orange"],
  limon: ["lemon", "lime"],
  lima: ["lime"],
  limonada: ["lemonade"],
  arandano: ["blueberry"],
  frambuesa: ["raspberry", "razz"],
  mora: ["blackberry", "berry"],
  cereza: ["cherry"],
  maracuya: ["passion"],
  coco: ["coconut"],
  pomelo: ["grapefruit"],
  guayaba: ["guava"],
  pera: ["pear"],
  melon: ["melon", "honeydew"],
  chicle: ["bubblegum", "bubble", "gum", "bubbaloo", "bubaloo", "bubbalo"],
  tabaco: ["tobacco"],
  frutos: ["berry", "berries"],
  frutal: ["fruit", "fruti", "frutti"],
  fruta: ["fruit", "fruti", "frutti"],
  pitaya: ["dragonfruit", "dragon"],
  dragon: ["dragonfruit", "dragon"],
  acido: ["sour"],
  dulce: ["candy", "sweet", "taffy"],
};

/**
 * Términos para buscar: lo escrito más sus equivalencias en inglés. Con 3
 * letras ya alcanza ("fru" → frutilla y fruta).
 */
export function terminosBusqueda(texto = "") {
  const q = normalizar(texto.trim());
  if (!q) return [];
  const terminos = new Set([q]);
  if (q.length >= 3) {
    for (const [es, en] of Object.entries(SINONIMOS)) {
      if (es.startsWith(q) || q.startsWith(es)) en.forEach((t) => terminos.add(t));
    }
  }
  return [...terminos];
}

/** ¿El texto coincide con alguno de los términos? */
export const coincideTexto = (texto, terminos) => {
  if (!terminos.length) return false;
  const t = normalizar(texto);
  return terminos.some((x) => t.includes(x));
};
