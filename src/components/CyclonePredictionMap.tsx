import { Wind, Gauge, CircleDot, AlertTriangle } from "lucide-react";

type TrackPoint = {
  id: string;
  x: number;
  y: number;
  time: string;
  category: string;
  forecast?: boolean;
};

export const cycloneTrack: TrackPoint[] = [
  { id: "t0", x: 18, y: 82, time: "Sat 18:00", category: "Deep depression" },
  { id: "t1", x: 30, y: 70, time: "Sun 00:00", category: "Cyclonic storm" },
  { id: "t2", x: 42, y: 58, time: "Sun 12:00", category: "Severe (now)" },
  { id: "t3", x: 55, y: 45, time: "Mon 00:00", category: "Very severe", forecast: true },
  { id: "t4", x: 68, y: 33, time: "Mon 12:00", category: "Landfall", forecast: true },
  { id: "t5", x: 80, y: 22, time: "Tue 00:00", category: "Weakening", forecast: true },
];

const current = cycloneTrack[2]!;

export const cycloneStats = {
  name: "Cyclone Vayu",
  windSpeed: 165,
  gusts: 185,
  pressure: 954,
  galeRadius: 210,
};

export function CyclonePredictionMap() {
  return (
    <section className="panel overflow-hidden">
      <div className="flex items-start justify-between gap-3 p-4 pb-3">
        <div>
          <p className="label-mono text-muted-foreground">disaster prediction</p>
          <h2 className="mt-1 font-display text-xl font-bold tracking-tight">
            {cycloneStats.name}
          </h2>
          <p className="text-xs text-muted-foreground">
            Forecast track · next 36 hours · updated 15 min ago
          </p>
        </div>
        <span className="flex items-center gap-1.5 rounded-full bg-danger/15 px-2.5 py-1 text-xs font-medium text-danger ring-1 ring-danger/40">
          <AlertTriangle className="h-3.5 w-3.5" /> Red alert
        </span>
      </div>

      <div className="relative aspect-[4/3] w-full">
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
          <defs>
            <pattern id="cgrid" width="8" height="8" patternUnits="userSpaceOnUse">
              <path d="M8 0H0V8" fill="none" stroke="var(--border)" strokeWidth="0.3" />
            </pattern>
          </defs>
          <rect width="100" height="100" fill="url(#cgrid)" />

          {/* coastline hint */}
          <path
            d="M0 18 C 22 26, 40 12, 62 20 S 92 40, 100 34"
            fill="none"
            stroke="var(--safe)"
            strokeWidth="0.6"
            opacity="0.5"
          />

          {/* cone of uncertainty */}
          <path
            d="M42 58 L58 52 L74 40 L88 30 L80 12 L64 24 L50 38 Z"
            fill="var(--warning)"
            opacity="0.14"
          />

          {/* track */}
          <path
            d="M18 82 L30 70 L42 58"
            fill="none"
            stroke="var(--danger)"
            strokeWidth="0.9"
          />
          <path
            d="M42 58 L55 45 L68 33 L80 22"
            fill="none"
            stroke="var(--danger)"
            strokeWidth="0.9"
            strokeDasharray="2.5 1.6"
            opacity="0.85"
          />

          {/* gale radius around current centre */}
          <circle
            cx={current.x}
            cy={current.y}
            r="17"
            fill="var(--danger)"
            opacity="0.1"
          />
          <circle
            cx={current.x}
            cy={current.y}
            r="17"
            fill="none"
            stroke="var(--danger)"
            strokeWidth="0.4"
            strokeDasharray="1.5 1.5"
            opacity="0.7"
          />

          {cycloneTrack.map((p) => (
            <circle
              key={p.id}
              cx={p.x}
              cy={p.y}
              r={p.id === current.id ? 2.2 : 1.4}
              fill={p.forecast ? "var(--background)" : "var(--danger)"}
              stroke="var(--danger)"
              strokeWidth="0.5"
            />
          ))}
        </svg>

        <span
          className="radar-ping absolute h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border border-danger/60"
          style={{ left: `${current.x}%`, top: `${current.y}%` }}
        />

        <div className="absolute left-3 top-3 rounded-md border border-border bg-background/85 px-2.5 py-1.5 backdrop-blur">
          <p className="label-mono text-muted-foreground">legend</p>
          <p className="mt-1 flex items-center gap-1.5 text-[11px]">
            <span className="h-0.5 w-4 bg-danger" /> observed
          </p>
          <p className="flex items-center gap-1.5 text-[11px]">
            <span className="h-0.5 w-4 border-t border-dashed border-danger" /> forecast
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 divide-x divide-border/70 border-t border-border/70">
        <Metric
          icon={Wind}
          label="wind speed"
          value={`${cycloneStats.windSpeed}`}
          unit="km/h"
          note={`gusts ${cycloneStats.gusts}`}
        />
        <Metric
          icon={Gauge}
          label="central pressure"
          value={`${cycloneStats.pressure}`}
          unit="hPa"
          note="falling 3 hPa/3h"
        />
        <Metric
          icon={CircleDot}
          label="gale-force radius"
          value={`${cycloneStats.galeRadius}`}
          unit="km"
          note="≥ 63 km/h winds"
        />
      </div>

      <div className="border-t border-border/70 p-4">
        <p className="label-mono text-muted-foreground">prediction path</p>
        <ul className="mt-3 space-y-2.5">
          {cycloneTrack.map((p) => (
            <li key={p.id} className="flex items-center gap-3">
              <span
                className={`h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-danger/50 ${
                  p.forecast ? "bg-background" : "bg-danger"
                }`}
              />
              <span className="label-mono w-24 shrink-0 text-muted-foreground">{p.time}</span>
              <span className="text-sm font-medium">{p.category}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  unit,
  note,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  unit: string;
  note: string;
}) {
  return (
    <div className="p-3.5 text-center">
      <Icon className="mx-auto h-4 w-4 text-danger" />
      <p className="mt-1.5 font-display text-lg font-bold leading-none tabular-nums">
        {value}
        <span className="ml-1 text-xs font-medium text-muted-foreground">{unit}</span>
      </p>
      <p className="label-mono mt-1 text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-[11px] text-muted-foreground">{note}</p>
    </div>
  );
}
