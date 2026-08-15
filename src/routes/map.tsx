import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Navigation, Hospital, Tent, User, Crosshair, Route as RouteIcon } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { mapPins, zones, zoneMeta, type MapPin as Pin } from "@/lib/mesh-data";

export const Route = createFileRoute("/map")({
  head: () => ({
    meta: [
      { title: "Live Rescue Map & Danger Zones | BeaconMesh" },
      {
        name: "description",
        content:
          "Track rescuers in real time, navigate offline to hospitals and refuge camps, and see red, orange, yellow and green danger zones around you.",
      },
      { property: "og:title", content: "Live Rescue Map & Danger Zones" },
      {
        property: "og:description",
        content: "Offline navigation to hospitals and camps with live rescuer positions.",
      },
    ],
  }),
  component: MapPage,
});

const pinIcon = { rescuer: Navigation, hospital: Hospital, camp: Tent, you: User };
const pinTone = {
  rescuer: "bg-accent text-accent-foreground",
  hospital: "bg-danger text-destructive-foreground",
  camp: "bg-safe text-primary-foreground",
  you: "bg-primary text-primary-foreground",
};

function MapPage() {
  const [active, setActive] = useState<Pin>(mapPins[0]!);

  return (
    <AppShell>
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-lg font-bold">Area map</h1>
          <p className="label-mono text-muted-foreground">offline tiles · mesh-synced</p>
        </div>
        <Button variant="secondary" size="sm">
          <Crosshair className="h-4 w-4" /> Recenter
        </Button>
      </div>

      <div className="panel relative mt-3 aspect-square overflow-hidden">
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
          <defs>
            <pattern id="mgrid" width="8" height="8" patternUnits="userSpaceOnUse">
              <path d="M8 0H0V8" fill="none" stroke="var(--border)" strokeWidth="0.3" />
            </pattern>
          </defs>
          <rect width="100" height="100" fill="url(#mgrid)" />
          {zones.map((z) => (
            <g key={z.id}>
              <circle cx={z.cx} cy={z.cy} r={z.r} fill={zoneMeta[z.level].hex} opacity="0.16" />
              <circle
                cx={z.cx}
                cy={z.cy}
                r={z.r}
                fill="none"
                stroke={zoneMeta[z.level].hex}
                strokeWidth="0.4"
                strokeDasharray="2 1.5"
                opacity="0.7"
              />
            </g>
          ))}
          <path
            d="M50 55 L58 48 L68 44"
            fill="none"
            stroke="var(--primary)"
            strokeWidth="0.8"
            strokeDasharray="2 1"
          />
        </svg>

        {mapPins.map((p) => {
          const Icon = pinIcon[p.kind];
          return (
            <button
              key={p.id}
              onClick={() => setActive(p)}
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              aria-label={p.label}
            >
              {p.kind === "you" && (
                <span className="radar-ping absolute inset-0 rounded-full border border-primary/60" />
              )}
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full shadow-lg ring-2 ring-background ${pinTone[p.kind]} ${
                  active.id === p.id ? "scale-125" : ""
                } transition-transform`}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
            </button>
          );
        })}

        <div className="absolute inset-x-3 bottom-3 rounded-lg border border-border bg-background/90 p-3 backdrop-blur">
          <p className="label-mono text-muted-foreground">{active.kind}</p>
          <div className="mt-0.5 flex items-center justify-between gap-3">
            <div>
              <p className="font-display font-bold">{active.label}</p>
              <p className="text-xs text-muted-foreground">{active.detail}</p>
            </div>
            <Button size="sm">
              <RouteIcon className="h-4 w-4" /> Navigate
            </Button>
          </div>
        </div>
      </div>

      <section className="panel mt-4 p-4">
        <h2 className="text-sm font-semibold">Danger zones</h2>
        <ul className="mt-3 space-y-2">
          {zones.map((z) => (
            <li
              key={z.id}
              className={`flex items-center gap-3 rounded-md p-2.5 ring-1 ${zoneMeta[z.level].bg} ${zoneMeta[z.level].ring}`}
            >
              <span
                className="h-8 w-1.5 rounded-full"
                style={{ backgroundColor: zoneMeta[z.level].hex }}
              />
              <div className="flex-1">
                <p className="text-sm font-medium">{z.name}</p>
                <p className="text-xs text-muted-foreground">{z.note}</p>
              </div>
              <span className={`label-mono ${zoneMeta[z.level].text}`}>
                {zoneMeta[z.level].label}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-4 grid gap-3 sm:grid-cols-2">
        {mapPins
          .filter((p) => p.kind === "hospital" || p.kind === "camp")
          .map((p) => {
            const Icon = pinIcon[p.kind];
            return (
              <div key={p.id} className="panel flex items-center gap-3 p-3.5">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-md ${p.kind === "hospital" ? "bg-danger/15 text-danger" : "bg-safe/15 text-safe"}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-medium">{p.label}</p>
                  <p className="text-xs text-muted-foreground">{p.detail}</p>
                </div>
              </div>
            );
          })}
      </section>
    </AppShell>
  );
}