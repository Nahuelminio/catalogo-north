import { useCallback, useEffect, useState } from "react";

/** Distancia en km entre dos puntos {lat, lng} (fórmula de haversine). */
export function distanciaKm(a, b) {
  const R = 6371;
  const rad = (g) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** "850 m", "3,4 km", "126 km" */
export function formatoDistancia(km) {
  if (km < 1) return `${Math.max(100, Math.round((km * 1000) / 50) * 50)} m`;
  if (km < 10) return `${km.toLocaleString("es-AR", { maximumFractionDigits: 1 })} km`;
  return `${Math.round(km)} km`;
}

/**
 * Ubicación del cliente para ordenar las sucursales por cercanía.
 * El permiso se pide recién cuando tocan el botón (pedirlo al entrar hace que
 * casi todos lo rechacen sin leer). Si ya lo habían dado en otra visita, se
 * usa directo. La ubicación no sale del celular: solo se usa para la cuenta.
 *
 * estado: "idle" | "pidiendo" | "ok" | "denegado" | "error" | "no-soportado"
 */
export default function useCercania() {
  const soportado = typeof navigator !== "undefined" && "geolocation" in navigator;
  const [estado, setEstado] = useState(soportado ? "idle" : "no-soportado");
  const [posicion, setPosicion] = useState(null);
  // true solo cuando la persona tocó el botón: ahí sí se cambia de sucursal
  const [pedidaPorToque, setPedidaPorToque] = useState(false);

  const pedir = useCallback(
    (porToque = true) => {
      if (!soportado) return;
      setEstado("pidiendo");
      setPedidaPorToque(porToque);
      navigator.geolocation.getCurrentPosition(
        (p) => {
          setPosicion({ lat: p.coords.latitude, lng: p.coords.longitude });
          setEstado("ok");
        },
        (err) => setEstado(err.code === err.PERMISSION_DENIED ? "denegado" : "error"),
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000 }
      );
    },
    [soportado]
  );

  // Si ya había dado permiso antes, se ordena solo sin volver a preguntar
  useEffect(() => {
    if (!soportado || !navigator.permissions?.query) return;
    let vivo = true;
    navigator.permissions
      .query({ name: "geolocation" })
      .then((r) => {
        if (vivo && r.state === "granted") pedir(false);
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [soportado, pedir]);

  return { estado, posicion, pedir, pedidaPorToque };
}
