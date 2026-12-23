import { useCallback, useEffect, useState } from "react";

// Un pedido guardado vence a las 12 h: después el stock ya cambió y no sirve
const VIGENCIA_MS = 12 * 60 * 60 * 1000;
const clave = (id) => `pedido:${id}`;

function leer(id) {
  if (!id) return [];
  try {
    const guardado = JSON.parse(localStorage.getItem(clave(id)) || "null");
    if (!guardado || Date.now() - guardado.fecha > VIGENCIA_MS) return [];
    return Array.isArray(guardado.items) ? guardado.items : [];
  } catch {
    return [];
  }
}

function guardar(id, items) {
  try {
    if (items.length) localStorage.setItem(clave(id), JSON.stringify({ fecha: Date.now(), items }));
    else localStorage.removeItem(clave(id));
  } catch {
    // modo privado o sin espacio: el pedido funciona igual, solo no se guarda
  }
}

/**
 * Pedido de la sucursal elegida, guardado en el celular. Así no se pierde si
 * la persona entra a la ficha de un modelo y vuelve, o recarga la página.
 * Cada sucursal tiene el suyo (cada una tiene su propio WhatsApp).
 */
export default function usePedido(sucursalId) {
  const [estado, setEstado] = useState(() => ({
    id: String(sucursalId || ""),
    items: leer(sucursalId),
  }));

  // Al cambiar de sucursal se carga el pedido guardado de esa
  useEffect(() => {
    const id = String(sucursalId || "");
    setEstado((e) => (e.id === id ? e : { id, items: leer(id) }));
  }, [sucursalId]);

  const setPedido = useCallback((cambio) => {
    setEstado((e) => {
      const items = typeof cambio === "function" ? cambio(e.items) : cambio;
      if (e.id) guardar(e.id, items);
      return { ...e, items };
    });
  }, []);

  // Mientras carga la sucursal nueva no se muestra el pedido de la anterior
  const pedido = estado.id === String(sucursalId || "") ? estado.items : [];
  return [pedido, setPedido];
}
