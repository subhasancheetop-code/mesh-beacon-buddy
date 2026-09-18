import { useEffect, useState } from "react";

export type Coords = { lat: number; lng: number };

/** Fallback used only until the browser grants a GPS fix. */
export const FALLBACK_LOCATION: Coords = { lat: 22.5726, lng: 88.3639 };

export function useLocation() {
  const [coords, setCoords] = useState<Coords | null>(null);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setDenied(true);
      return;
    }
    const watch = navigator.geolocation.watchPosition(
      (pos) => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setDenied(true),
      { enableHighAccuracy: true, maximumAge: 30_000, timeout: 15_000 },
    );
    return () => navigator.geolocation.clearWatch(watch);
  }, []);

  return { coords, denied, effective: coords ?? (denied ? FALLBACK_LOCATION : null) };
}
