/* eslint-disable @typescript-eslint/no-explicit-any */

export type MapsApi = any;

declare global {
  interface Window {
    google?: { maps?: MapsApi };
    initRavenMaps?: () => void;
  }
}

let pending: Promise<MapsApi> | undefined;

export function loadGoogleMaps(): Promise<MapsApi> {
  if (typeof window === "undefined") return Promise.reject(new Error("Maps unavailable"));
  if (window.google?.maps) return Promise.resolve(window.google.maps);
  if (pending) return pending;

  pending = new Promise<MapsApi>((resolve, reject) => {
    const key = import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY"];
    const channel = import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID"] ?? "raven";
    if (!key) {
      reject(new Error("Map key unavailable"));
      return;
    }

    window.initRavenMaps = () => {
      const maps = window.google?.maps;
      if (maps) resolve(maps);
      else reject(new Error("Map failed to initialize"));
    };

    const script = document.createElement("script");
    script.async = true;
    script.onerror = () => reject(new Error("Map failed to load"));
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      key,
    )}&loading=async&callback=initRavenMaps&channel=${encodeURIComponent(channel)}`;
    document.head.appendChild(script);
  });

  return pending;
}

export function staticMapUrl(center: { lat: number; lng: number }, zoom: number, size = 640): string {
  const key = import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY"] ?? "";
  return `https://maps.googleapis.com/maps/api/staticmap?center=${center.lat},${center.lng}&zoom=${zoom}&size=${size}x${size}&scale=2&maptype=roadmap&key=${key}`;
}
