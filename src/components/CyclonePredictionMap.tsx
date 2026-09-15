import { Wind, Gauge, CircleDot, Waves, CloudRain, Mountain, Building2, Users, Activity, Compass } from "lucide-react";
import { CycloneGeoMap } from "@/components/CycloneGeoMap";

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
      <CycloneGeoMap />

      <div className="p-4 sm:p-5">
        <div className="flex items-end justify-between gap-4 border-b border-border/70 pb-4">
          <div>
            <p className="label-mono text-primary">live cyclone intelligence</p>
            <h2 className="mt-1 font-display text-2xl font-bold">{cycloneStats.name}</h2>
            <p className="text-xs text-muted-foreground">Severe cyclonic storm · updated 4 min ago</p>
          </div>
          <div className="text-right">
            <p className="font-display text-3xl font-bold tabular-nums">{cycloneStats.windSpeed}<span className="ml-1 text-xs text-muted-foreground">km/h</span></p>
            <p className="label-mono text-danger">gusts {cycloneStats.gusts}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border/70 bg-border/70 sm:grid-cols-4">
          <Metric icon={Gauge} label="central pressure" value={`${cycloneStats.pressure}`} unit="hPa" note="−3 hPa / 3h" />
          <Metric icon={CircleDot} label="gale radius" value={`${cycloneStats.galeRadius}`} unit="km" note="≥63 km/h" />
          <Metric icon={Waves} label="storm surge" value="3.8–5.2" unit="m" note="very high" tone="warning" />
          <Metric icon={CloudRain} label="24h rainfall" value="240–310" unit="mm" note="extreme" tone="primary" />
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between">
            <h3 className="label-mono text-muted-foreground">cyclone formation signals</h3>
            <span className="text-[10px] font-bold uppercase text-danger">Highly favourable</span>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Factor label="Sea surface temperature" value="30.1°C" note="threshold 26.5°C" level={92} tone="danger" />
            <Factor label="Vertical wind shear" value="8 kt · low" note="favourable below 20 kt" level={34} tone="safe" />
            <Factor label="Atmospheric moisture" value="86%" note="lower–mid troposphere" level={86} tone="primary" />
            <Factor label="Low-level vorticity" value="High" note="strong cyclonic rotation" level={81} tone="warning" />
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <IntelligenceBlock
            icon={Compass}
            title="Path & movement"
            rows={[
              ["Steering currents", "NNW · 17 km/h"],
              ["Coriolis effect", "Right deflection"],
              ["Beta drift", "Poleward / westward"],
              ["Fujiwhara interaction", "None within 1,400 km"],
            ]}
          />
          <IntelligenceBlock
            icon={Activity}
            title="Damage potential"
            rows={[
              ["Landfall window", "Mon · 10:00–14:00"],
              ["Coastal shelf", "Shallow · surge amplified"],
              ["Freshwater flooding", "Extreme"],
              ["Confidence", "78% · high"],
            ]}
          />
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <Risk icon={Mountain} label="Terrain" value="High" note="floods + slides" tone="warning" />
          <Risk icon={Users} label="Population" value="1.2M" note="potentially exposed" tone="danger" />
          <Risk icon={Building2} label="Infrastructure" value="Critical" note="coastal housing" tone="danger" />
        </div>

        <div className="invisible-scrollbar mt-5 overflow-x-auto pb-1">
          <div className="flex min-w-[620px] items-start">
            {cycloneTrack.map((point, index) => (
              <div key={point.id} className="relative flex-1 pr-3 last:pr-0">
                {index < cycloneTrack.length - 1 && <span className="absolute left-3 right-0 top-2 h-px bg-danger/50" />}
                <span className={`relative block h-4 w-4 rounded-full border-2 border-danger ${point.forecast ? "bg-card" : "bg-danger"}`} />
                <p className="label-mono mt-2 text-muted-foreground">{point.time}</p>
                <p className="mt-1 text-xs font-semibold">{point.category}</p>
              </div>
            ))}
          </div>
        </div>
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
  tone = "danger",
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  unit: string;
  note: string;
  tone?: "danger" | "warning" | "primary";
}) {
  const tones = { danger: "text-danger", warning: "text-warning", primary: "text-primary" };
  return (
    <div className="bg-card p-3.5">
      <Icon className={`h-4 w-4 ${tones[tone]}`} />
      <p className="mt-2 font-display text-lg font-bold leading-none tabular-nums">
        {value}
        <span className="ml-1 text-xs font-medium text-muted-foreground">{unit}</span>
      </p>
      <p className="label-mono mt-1 text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-[11px] text-muted-foreground">{note}</p>
    </div>
  );
}

function Factor({ label, value, note, level, tone }: { label: string; value: string; note: string; level: number; tone: "danger" | "safe" | "primary" | "warning" }) {
  const bar = { danger: "bg-danger", safe: "bg-safe", primary: "bg-primary", warning: "bg-warning" }[tone];
  return (
    <div>
      <div className="flex items-end justify-between gap-3"><p className="text-xs font-semibold">{label}</p><p className="text-xs font-bold tabular-nums">{value}</p></div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary"><div className={`h-full rounded-full ${bar}`} style={{ width: `${level}%` }} /></div>
      <p className="mt-1 text-[10px] text-muted-foreground">{note}</p>
    </div>
  );
}

function IntelligenceBlock({ icon: Icon, title, rows }: { icon: React.ElementType; title: string; rows: [string, string][] }) {
  return (
    <div className="rounded-md border border-border/70 bg-secondary/25 p-3.5">
      <h3 className="flex items-center gap-2 text-xs font-bold uppercase"><Icon className="h-4 w-4 text-primary" /> {title}</h3>
      <dl className="mt-3 space-y-2">{rows.map(([label, value]) => <div key={label} className="flex justify-between gap-3 text-xs"><dt className="text-muted-foreground">{label}</dt><dd className="text-right font-semibold">{value}</dd></div>)}</dl>
    </div>
  );
}

function Risk({ icon: Icon, label, value, note, tone }: { icon: React.ElementType; label: string; value: string; note: string; tone: "warning" | "danger" }) {
  return (
    <div className={`rounded-md border p-3 ${tone === "danger" ? "border-danger/30 bg-danger/10" : "border-warning/30 bg-warning/10"}`}>
      <Icon className={`h-4 w-4 ${tone === "danger" ? "text-danger" : "text-warning"}`} />
      <div className="mobile-marquee mt-2">
        <div className="mobile-marquee-track">
          <span className="label-mono text-muted-foreground">{label}</span>
          <span className="mx-2 text-muted-foreground sm:hidden">·</span>
          <span className="text-sm font-bold">{value}</span>
          <span className="mx-2 text-muted-foreground sm:hidden">·</span>
          <span className="text-[10px] text-muted-foreground">{note}</span>
        </div>
      </div>
    </div>
  );
}
