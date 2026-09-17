/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Layers3, Navigation } from "lucide-react";
import { loadGoogleMaps } from "@/lib/google-maps";

type Point = { lat: number; lng: number };

export function CycloneGeoMap({
  observed,
  forecast,
  active,
  movement,
  label,
  center,
}: {
  observed: Point[];
  forecast: Point[];
  active: boolean;
  movement: string;
  label: string;
  center: Point;
}) {
  const mapNode = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    const overlays: any[] = [];

    void loadGoogleMaps()
      .then((maps: any) => {
        if (!alive || !mapNode.current) return;
        const focus = observed[observed.length - 1] ?? center;
        const map = new maps.Map(mapNode.current, {
          center: focus,
          zoom: active ? 5 : 9,
          disableDefaultUI: true,
          gestureHandling: "cooperative",
          clickableIcons: false,
        });

        if (observed.length > 1) {
          overlays.push(new maps.Polyline({ map, path: observed, strokeColor: "#ef4444", strokeWeight: 4 }));
        }
        if (forecast.length > 1) {
          overlays.push(
            new maps.Polyline({
              map,
              path: forecast,
              strokeColor: "#ef4444",
              strokeWeight: 4,
              strokeOpacity: 0,
              icons: [{ icon: { path: "M 0,-1 0,1", strokeOpacity: 1, scale: 3 }, offset: "0", repeat: "14px" }],
            }),
          );
          overlays.push(
            new maps.Circle({
              map,
              center: forecast[forecast.length - 1],
              radius: 220000,
              fillColor: "#ef4444",
              fillOpacity: 0.1,
              strokeColor: "#f59e0b",
              strokeOpacity: 0.8,
              strokeWeight: 1,
            }),
          );
        }

        [...observed, ...forecast.slice(1)].forEach((point, index) => {
          overlays.push(
            new maps.Marker({
              map,
              position: point,
              icon: {
                path: maps.SymbolPath.CIRCLE,
                fillColor: index < observed.length ? "#ef4444" : "#ffffff",
                fillOpacity: 1,
                strokeColor: "#ef4444",
                strokeWeight: 2,
                scale: index === observed.length - 1 ? 7 : 5,
              },
            }),
          );
        });

        if (!active) {
          overlays.push(
            new maps.Marker({
              map,
              position: center,
              icon: {
                path: maps.SymbolPath.CIRCLE,
                fillColor: "#2563eb",
                fillOpacity: 1,
                strokeColor: "#ffffff",
                strokeWeight: 2,
                scale: 7,
              },
            }),
          );
        }
      })
      .catch(() => setFailed(true));

    return () => {
      alive = false;
      overlays.forEach((o) => o?.setMap?.(null));
    };
  }, [observed, forecast, active, center]);

  return (
    <div className="relative h-[23rem] overflow-hidden bg-secondary sm:h-[28rem]">
      <div ref={mapNode} className="absolute inset-0" aria-label="Live storm tracking map" />
      {failed && (
        <div className="absolute inset-0 grid place-items-center bg-secondary p-8 text-center">
          <p className="text-sm text-muted-foreground">Map unavailable offline. Live readings remain below.</p>
        </div>
      )}
      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3">
        <div className="flex flex-wrap gap-2">
          <span
            className={`flex items-center gap-1.5 rounded px-2 py-1 text-[10px] font-bold uppercase ${active ? "bg-danger text-destructive-foreground" : "bg-safe text-primary-foreground"}`}
          >
            <AlertTriangle className="h-3 w-3" /> {active ? "Active system" : "No active cyclone"}
          </span>
          <span className="rounded border border-border bg-background/85 px-2 py-1 text-[10px] font-semibold text-foreground backdrop-blur">
            {label}
          </span>
        </div>
        <span className="flex items-center gap-1 rounded border border-border bg-background/85 px-2 py-1 text-[10px] text-muted-foreground backdrop-blur">
          <Layers3 className="h-3 w-3" /> Live feed
        </span>
      </div>
      <div className="absolute bottom-3 left-3 rounded border border-border bg-background/90 p-2.5 text-[10px] shadow-lg backdrop-blur">
        <p className="label-mono text-muted-foreground">track</p>
        <p className="mt-1 flex items-center gap-2">
          <span className="h-0.5 w-5 bg-danger" /> Observed
        </p>
        <p className="mt-1 flex items-center gap-2">
          <span className="w-5 border-t-2 border-dashed border-danger" /> Forecast
        </p>
      </div>
      <div className="absolute bottom-3 right-3 rounded border border-primary/40 bg-background/90 px-3 py-2 text-right shadow-lg backdrop-blur">
        <p className="flex items-center justify-end gap-1 label-mono text-primary">
          <Navigation className="h-3 w-3" /> Movement
        </p>
        <p className="mt-0.5 text-sm font-bold">{movement}</p>
      </div>
    </div>
  );
}
