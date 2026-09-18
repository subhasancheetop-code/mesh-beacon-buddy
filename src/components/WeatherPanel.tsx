import {
  CloudRain,
  CloudLightning,
  Cloud,
  Sun,
  CloudSun,
  Droplets,
  Wind,
  Eye,
  Gauge,
  Thermometer,
  Compass,
} from "lucide-react";
import type { LiveWeather } from "@/lib/weather.functions";

function iconFor(condition: string): React.ElementType {
  const c = condition.toLowerCase();
  if (c.includes("thunder") || c.includes("storm")) return CloudLightning;
  if (c.includes("rain") || c.includes("shower") || c.includes("drizzle")) return CloudRain;
  if (c.includes("partly") || c.includes("mostly sunny")) return CloudSun;
  if (c.includes("cloud")) return Cloud;
  return Sun;
}

export function WeatherPanel({ weather }: { weather: LiveWeather }) {
  const { current, hourly, daily } = weather;
  const HeroIcon = iconFor(current.condition);
  const today = daily[0];

  return (
    <section className="panel overflow-hidden">
      <div className="relative overflow-hidden border-b border-border/70 bg-secondary/25 p-5">
        <div className="absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l from-primary/10 to-transparent" />
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <p className="label-mono text-primary">live conditions · {weather.place}</p>
            <div className="mt-1 flex items-end gap-2">
              <p className="font-display text-6xl font-bold leading-none tabular-nums">{current.temperature}°</p>
              <p className="pb-0.5 text-sm text-muted-foreground">Feels {current.feelsLike}°</p>
            </div>
            <p className="mt-2 text-base font-semibold">{current.condition}</p>
            {today && (
              <p className="text-xs text-muted-foreground">
                H {today.hi}° · L {today.lo}°
              </p>
            )}
          </div>
          <div className="rounded-md border border-primary/30 bg-primary/10 p-3">
            <HeroIcon className="h-12 w-12 text-primary" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-px bg-border/70 sm:grid-cols-4">
        <Cell icon={Droplets} label="humidity" value={`${current.humidity}%`} />
        <Cell icon={Wind} label="wind" value={`${current.windKph} km/h`} />
        <Cell icon={Gauge} label="pressure" value={`${current.pressureHpa} hPa`} />
        <Cell icon={Eye} label="visibility" value={`${current.visibilityKm} km`} />
        <Cell icon={CloudRain} label="rain chance" value={`${current.rainProbability}%`} />
        <Cell icon={Thermometer} label="UV index" value={String(current.uvIndex)} />
        <Cell icon={Compass} label="wind dir" value={current.windDirection} />
        <Cell icon={Thermometer} label="dew point" value={`${current.dewPoint}°`} />
      </div>

      <div className="p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <p className="label-mono text-muted-foreground">hourly outlook</p>
          <p className="text-[10px] text-muted-foreground">Rain probability</p>
        </div>
        <div className="invisible-scrollbar mt-3 flex gap-2 overflow-x-auto pb-2">
          {hourly.map((h, i) => {
            const Icon = iconFor(h.condition);
            return (
              <div
                key={`${h.time}-${i}`}
                className={`flex min-w-[4.5rem] flex-col items-center gap-2 rounded-md border px-2.5 py-3 ${i === 0 ? "border-primary/50 bg-primary/10" : "border-border/60 bg-secondary/25"}`}
              >
                <span className="label-mono text-muted-foreground">{h.time}</span>
                <Icon className="h-4 w-4 text-primary" />
                <span className="text-sm font-semibold tabular-nums">{h.temp}°</span>
                <span className="flex items-center gap-1 text-[11px] text-primary tabular-nums">
                  <Droplets className="h-3 w-3" />
                  {h.rain}%
                </span>
              </div>
            );
          })}
        </div>

        <p className="label-mono mt-5 text-muted-foreground">5-day outlook</p>
        <ul className="mt-2 divide-y divide-border/70 overflow-hidden rounded-md border border-border/70">
          {daily.map((d, i) => {
            const Icon = iconFor(d.condition);
            return (
              <li key={`${d.day}-${i}`} className="flex items-center gap-3 bg-card px-3 py-3">
                <span className="w-14 text-sm font-semibold">{d.day}</span>
                <Icon className="h-4 w-4 text-primary" />
                <span className="w-10 text-xs tabular-nums text-accent">{d.rain}%</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-1.5 rounded-full bg-primary/70"
                    style={{ width: `${Math.max(10, Math.min(100, (d.hi - 10) * 3))}%` }}
                  />
                </div>
                <span className="w-16 text-right text-sm tabular-nums">
                  {d.hi}° <span className="text-muted-foreground">{d.lo}°</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function Cell({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="flex flex-col items-start gap-1 bg-card p-3.5">
      <Icon className="h-4 w-4 text-primary" />
      <span className="text-sm font-semibold">{value}</span>
      <span className="label-mono text-muted-foreground">{label}</span>
    </div>
  );
}
