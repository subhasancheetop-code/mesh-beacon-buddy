import { Gauge, CircleDot, Waves, CloudRain, Users, Building2, Activity, Compass, Mountain } from "lucide-react";
import { CycloneGeoMap } from "@/components/CycloneGeoMap";
import type { StormIntel, LiveWeather } from "@/lib/weather.functions";

export function CyclonePredictionMap({
  storm,
  weather,
  center,
}: {
  storm: StormIntel;
  weather: LiveWeather;
  center: { lat: number; lng: number };
}) {
  const surge = storm.active && storm.windKph > 90 ? "High" : storm.windKph > 60 ? "Moderate" : "Low";

  return (
    <section className="panel overflow-hidden">
      <CycloneGeoMap
        observed={storm.observed}
        forecast={storm.forecast}
        active={storm.active}
        movement={storm.movement}
        label={storm.active ? `${storm.classification} · advisory feed` : `${weather.place} · live conditions`}
        center={center}
      />

      <div className="p-4 sm:p-5">
        <div className="flex items-end justify-between gap-4 border-b border-border/70 pb-4">
          <div>
            <p className="label-mono text-primary">live storm intelligence</p>
            <h2 className="mt-1 font-display text-2xl font-bold">{storm.name}</h2>
            <p className="text-xs text-muted-foreground">
              {storm.source} · updated {new Date(weather.updatedAt).toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" })}
            </p>
          </div>
          <div className="text-right">
            <p className="font-display text-3xl font-bold tabular-nums">
              {storm.windKph}
              <span className="ml-1 text-xs text-muted-foreground">km/h</span>
            </p>
            <p className="label-mono text-danger">gusts {storm.gustKph}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border/70 bg-border/70 sm:grid-cols-4">
          <Metric icon={Gauge} label="central pressure" value={storm.pressureHpa ? String(storm.pressureHpa) : "—"} unit="hPa" note={storm.active ? "advisory" : "local MSLP"} />
          <Metric
            icon={CircleDot}
            label="distance to system"
            value={storm.distanceKm === null ? "—" : String(storm.distanceKm)}
            unit="km"
            note={storm.active ? "from you" : "none tracked"}
          />
          <Metric icon={Waves} label="surge potential" value={surge} unit="" note="wind-derived" tone="warning" />
          <Metric
            icon={CloudRain}
            label="rain chance"
            value={String(weather.current.rainProbability)}
            unit="%"
            note="next hours"
            tone="primary"
          />
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between">
            <h3 className="label-mono text-muted-foreground">formation & intensity signals</h3>
            <span className="text-[10px] font-bold uppercase text-danger">
              {storm.active ? "Active advisory" : "Stable"}
            </span>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Factor
              label="Atmospheric moisture"
              value={`${weather.current.humidity}%`}
              note="relative humidity, live"
              level={weather.current.humidity}
              tone="primary"
            />
            <Factor
              label="Sustained wind"
              value={`${storm.local.windKph} km/h`}
              note={`gusting ${storm.local.gustKph} km/h`}
              level={Math.min(100, storm.local.windKph)}
              tone={storm.local.windKph > 60 ? "danger" : "safe"}
            />
            <Factor
              label="Mean sea-level pressure"
              value={`${storm.local.seaLevelPressure} hPa`}
              note="below 1000 hPa signals deepening"
              level={Math.max(0, Math.min(100, (1015 - storm.local.seaLevelPressure) * 5))}
              tone="warning"
            />
            <Factor
              label="Dew point"
              value={`${weather.current.dewPoint}°C`}
              note="warm, moist air fuels storms"
              level={Math.max(0, Math.min(100, weather.current.dewPoint * 3))}
              tone="danger"
            />
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <IntelligenceBlock
            icon={Compass}
            title="Path & movement"
            rows={[
              ["Reported movement", storm.movement],
              ["Current position", storm.position ? `${storm.position.lat.toFixed(1)}° , ${storm.position.lng.toFixed(1)}°` : "—"],
              ["Advisory time", new Date(storm.advisoryTime).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" })],
              ["Source", storm.active ? "NOAA NHC" : "Google Weather"],
            ]}
          />
          <IntelligenceBlock
            icon={Activity}
            title="Local impact now"
            rows={[
              ["Condition", storm.local.condition],
              ["Wind", `${storm.local.windKph} km/h ${weather.current.windDirection}`],
              ["Humidity", `${storm.local.humidity}%`],
              ["Visibility", `${weather.current.visibilityKm} km`],
            ]}
          />
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <Risk icon={Mountain} label="Terrain" value={surge} note="flood exposure" tone="warning" />
          <Risk icon={Users} label="Population" value={weather.place} note="area at risk" tone="danger" />
          <Risk icon={Building2} label="Infrastructure" value={storm.active ? "Watch" : "Normal"} note="power & housing" tone="danger" />
        </div>

        {storm.timeline.length > 0 && (
          <div className="invisible-scrollbar mt-5 overflow-x-auto pb-1">
            <div className="flex min-w-[620px] items-start">
              {storm.timeline.map((point, index) => (
                <div key={point.time + index} className="relative flex-1 pr-3 last:pr-0">
                  {index < storm.timeline.length - 1 && (
                    <span className="absolute left-3 right-0 top-2 h-px bg-danger/50" />
                  )}
                  <span
                    className={`relative block h-4 w-4 rounded-full border-2 border-danger ${point.forecast ? "bg-card" : "bg-danger"}`}
                  />
                  <p className="label-mono mt-2 text-muted-foreground">{point.time}</p>
                  <p className="mt-1 text-xs font-semibold">{point.category}</p>
                </div>
              ))}
            </div>
          </div>
        )}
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
        {unit && <span className="ml-1 text-xs font-medium text-muted-foreground">{unit}</span>}
      </p>
      <p className="label-mono mt-1 text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-[11px] text-muted-foreground">{note}</p>
    </div>
  );
}

function Factor({
  label,
  value,
  note,
  level,
  tone,
}: {
  label: string;
  value: string;
  note: string;
  level: number;
  tone: "danger" | "safe" | "primary" | "warning";
}) {
  const bar = { danger: "bg-danger", safe: "bg-safe", primary: "bg-primary", warning: "bg-warning" }[tone];
  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <p className="text-xs font-semibold">{label}</p>
        <p className="text-xs font-bold tabular-nums">{value}</p>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary">
        <div className={`h-full rounded-full ${bar}`} style={{ width: `${Math.max(3, Math.min(100, level))}%` }} />
      </div>
      <p className="mt-1 text-[10px] text-muted-foreground">{note}</p>
    </div>
  );
}

function IntelligenceBlock({
  icon: Icon,
  title,
  rows,
}: {
  icon: React.ElementType;
  title: string;
  rows: [string, string][];
}) {
  return (
    <div className="rounded-md border border-border/70 bg-secondary/25 p-3.5">
      <h3 className="flex items-center gap-2 text-xs font-bold uppercase">
        <Icon className="h-4 w-4 text-primary" /> {title}
      </h3>
      <dl className="mt-3 space-y-2">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3 text-xs">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-right font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Risk({
  icon: Icon,
  label,
  value,
  note,
  tone,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  note: string;
  tone: "warning" | "danger";
}) {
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
