import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Layers3, Navigation } from "lucide-react";

type MapsApi = {
  Map: new (node: HTMLElement, options: Record<string, unknown>) => unknown;
  Marker: new (options: Record<string, unknown>) => unknown;
  Polyline: new (options: Record<string, unknown>) => unknown;
  Polygon: new (options: Record<string, unknown>) => unknown;
  Circle: new (options: Record<string, unknown>) => unknown;
  SymbolPath: { CIRCLE: unknown };
};

declare global {
  interface Window {
    google?: { maps?: MapsApi };
    initRavenCycloneMap?: () => void;
  }
}

const observed = [
  { lat: 12.2, lng: 82.2 },
  { lat: 13.5, lng: 83.7 },
  { lat: 14.8, lng: 85.2 },
];

const forecast = [
  observed[2],
  { lat: 16.2, lng: 86.9 },
  { lat: 17.8, lng: 88.2 },
  { lat: 19.1, lng: 89.4 },
];

function loadMaps(): Promise<MapsApi> {
  return new Promise((resolve, reject) => {
    const ready = window.google?.maps;
    if (ready) {
      resolve(ready);
      return;
    }

    const key = import.meta.env.VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY;
    const channel = import.meta.env.VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID;
    if (!key) {
      reject(new Error("Map key unavailable"));
      return;
    }

    window.initRavenCycloneMap = () => {
      const maps = window.google?.maps;
      if (maps) resolve(maps);
      else reject(new Error("Map failed to initialize"));
    };

    const existing = document.querySelector<HTMLScriptElement>("script[data-raven-maps]");
    if (existing) return;
    const script = document.createElement("script");
    script.dataset.ravenMaps = "true";
    script.async = true;
    script.onerror = () => reject(new Error("Map failed to load"));
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&loading=async&callback=initRavenCycloneMap&channel=${encodeURIComponent(channel ?? "raven-cyclone")}`;
    document.head.appendChild(script);
  });
}

export function CycloneGeoMap() {
  const mapNode = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    void loadMaps()
      .then((maps) => {
        if (!active || !mapNode.current) return;
        const map = new maps.Map(mapNode.current, {
          center: { lat: 16.1, lng: 86.2 },
          zoom: 5,
          disableDefaultUI: true,
          gestureHandling: "cooperative",
          clickableIcons: false,
          styles: [
            { featureType: "poi", stylers: [{ visibility: "off" }] },
            { featureType: "transit", stylers: [{ visibility: "off" }] },
            { elementType: "labels.text.fill", stylers: [{ color: "#d4d4d8" }] },
            { elementType: "labels.text.stroke", stylers: [{ color: "#18181b" }] },
            { featureType: "water", elementType: "geometry", stylers: [{ color: "#172033" }] },
            { featureType: "landscape", elementType: "geometry", stylers: [{ color: "#27272a" }] },
            { featureType: "road", stylers: [{ visibility: "simplified" }, { color: "#3f3f46" }] },
          ],
        });

        new maps.Polygon({
          map,
          paths: [
            { lat: 14.5, lng: 84.8 },
            { lat: 15.4, lng: 85.8 },
            { lat: 17.3, lng: 87.4 },
            { lat: 20.4, lng: 90.8 },
            { lat: 18.1, lng: 88.1 },
            { lat: 16.4, lng: 86.1 },
          ],
          fillColor: "#ef4444",
          fillOpacity: 0.13,
          strokeOpacity: 0,
        });
        new maps.Polyline({ map, path: observed, strokeColor: "#ef4444", strokeWeight: 4 });
        new maps.Polyline({
          map,
          path: forecast,
          strokeColor: "#ef4444",
          strokeWeight: 4,
          strokeOpacity: 0.9,
          icons: [{ icon: { path: "M 0,-1 0,1", strokeOpacity: 1, scale: 3 }, offset: "0", repeat: "14px" }],
        });
        new maps.Circle({
          map,
          center: observed[2],
          radius: 210000,
          fillColor: "#ef4444",
          fillOpacity: 0.12,
          strokeColor: "#f59e0b",
          strokeOpacity: 0.85,
          strokeWeight: 1,
        });

        [...observed, ...forecast.slice(1)].forEach((point, index) => {
          new maps.Marker({
            map,
            position: point,
            title: index === 2 ? "Cyclone Vayu — current centre" : `Track point ${index + 1}`,
            icon: {
              path: maps.SymbolPath.CIRCLE,
              fillColor: index <= 2 ? "#ef4444" : "#18181b",
              fillOpacity: 1,
              strokeColor: "#ef4444",
              strokeWeight: 2,
              scale: index === 2 ? 7 : 5,
            },
          });
        });
      })
      .catch(() => setFailed(true));
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="relative h-[23rem] overflow-hidden bg-secondary sm:h-[28rem]">
      <div ref={mapNode} className="absolute inset-0" aria-label="Geographic cyclone forecast map" />
      {failed && (
        <div className="absolute inset-0 grid place-items-center bg-secondary p-8 text-center">
          <p className="text-sm text-muted-foreground">Geographic map unavailable. Storm data remains available below.</p>
        </div>
      )}
      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 bg-gradient-to-b from-background/90 to-transparent p-3 pb-12">
        <div className="flex flex-wrap gap-2">
          <span className="flex items-center gap-1.5 rounded bg-danger px-2 py-1 text-[10px] font-bold uppercase text-destructive-foreground">
            <AlertTriangle className="h-3 w-3" /> Extreme risk
          </span>
          <span className="rounded border border-border bg-background/85 px-2 py-1 text-[10px] font-semibold text-foreground backdrop-blur">
            36-hour forecast
          </span>
        </div>
        <span className="flex items-center gap-1 rounded border border-border bg-background/85 px-2 py-1 text-[10px] text-muted-foreground backdrop-blur">
          <Layers3 className="h-3 w-3" /> Terrain + exposure
        </span>
      </div>
      <div className="absolute bottom-3 left-3 rounded border border-border bg-background/90 p-2.5 text-[10px] shadow-lg backdrop-blur">
        <p className="label-mono text-muted-foreground">track</p>
        <p className="mt-1 flex items-center gap-2"><span className="h-0.5 w-5 bg-danger" /> Observed</p>
        <p className="mt-1 flex items-center gap-2"><span className="w-5 border-t-2 border-dashed border-danger" /> Forecast</p>
      </div>
      <div className="absolute bottom-3 right-3 rounded border border-primary/40 bg-background/90 px-3 py-2 text-right shadow-lg backdrop-blur">
        <p className="flex items-center justify-end gap-1 label-mono text-primary"><Navigation className="h-3 w-3" /> Movement</p>
        <p className="mt-0.5 text-sm font-bold">NNW · 17 km/h</p>
        <p className="text-[10px] text-muted-foreground">14.8°N · 85.2°E</p>
      </div>
    </div>
  );
}