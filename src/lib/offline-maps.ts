import type { Facility, RouteResult } from "@/lib/places.functions";
import type { LocalZone } from "@/lib/zones";
import { staticMapUrl } from "@/lib/google-maps";

const KEY = "raven.offline-map-pack";
const CACHE = "raven-offline-map-tiles";
export const OFFLINE_ZOOMS = [12, 14, 16];

export type OfflinePack = {
  name: string;
  center: { lat: number; lng: number };
  downloadedAt: string;
  facilities: Facility[];
  zones: LocalZone[];
  routes: Record<string, RouteResult>;
  sizeKb: number;
};

export function readPack(): OfflinePack | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as OfflinePack) : null;
  } catch {
    return null;
  }
}

export function deletePack(): void {
  window.localStorage.removeItem(KEY);
  void caches?.delete(CACHE);
}

export async function savePack(pack: Omit<OfflinePack, "sizeKb">): Promise<OfflinePack> {
  let bytes = 0;
  if (typeof caches !== "undefined") {
    const cache = await caches.open(CACHE);
    for (const zoom of OFFLINE_ZOOMS) {
      const url = staticMapUrl(pack.center, zoom);
      const response = await fetch(url);
      if (!response.ok) continue;
      const blob = await response.blob();
      bytes += blob.size;
      await cache.put(url, new Response(blob, { headers: { "content-type": "image/png" } }));
    }
  }

  const full: OfflinePack = {
    ...pack,
    sizeKb: Math.round((bytes + JSON.stringify(pack).length) / 1024),
  };
  window.localStorage.setItem(KEY, JSON.stringify(full));
  return full;
}

export async function loadCachedTile(center: { lat: number; lng: number }, zoom: number): Promise<string | null> {
  if (typeof caches === "undefined") return null;
  const cache = await caches.open(CACHE);
  const hit = await cache.match(staticMapUrl(center, zoom));
  if (!hit) return null;
  return URL.createObjectURL(await hit.blob());
}
