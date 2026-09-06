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
  Sunrise,
  Sunset,
  Thermometer,
} from "lucide-react";

const icons = {
  storm: CloudLightning,
  rain: CloudRain,
  cloud: Cloud,
  sun: Sun,
  partly: CloudSun,
} as const;

type Cond = keyof typeof icons;

const hourly: { time: string; temp: number; cond: Cond; rain: number }[] = [
  { time: "Now", temp: 28, cond: "storm", rain: 90 },
  { time: "21:00", temp: 27, cond: "storm", rain: 92 },
  { time: "22:00", temp: 27, cond: "rain", rain: 85 },
  { time: "23:00", temp: 26, cond: "rain", rain: 78 },
  { time: "00:00", temp: 26, cond: "rain", rain: 70 },
  { time: "01:00", temp: 25, cond: "cloud", rain: 55 },
  { time: "02:00", temp: 25, cond: "cloud", rain: 40 },
];

const daily: { day: string; hi: number; lo: number; cond: Cond; rain: number }[] = [
  { day: "Today", hi: 29, lo: 25, cond: "storm", rain: 90 },
  { day: "Mon", hi: 28, lo: 24, cond: "storm", rain: 95 },
  { day: "Tue", hi: 30, lo: 25, cond: "rain", rain: 65 },
  { day: "Wed", hi: 32, lo: 26, cond: "partly", rain: 30 },
  { day: "Thu", hi: 33, lo: 26, cond: "sun", rain: 10 },
];

export function WeatherPanel() {
  return (
    <section className="panel overflow-hidden">
      <div className="flex items-center justify-between gap-3 p-4">
        <div>
          <p className="label-mono text-muted-foreground">weather · sector 6</p>
          <div className="mt-1 flex items-end gap-2">
            <p className="font-display text-4xl font-bold leading-none tabular-nums">28°</p>
            <p className="pb-0.5 text-sm text-muted-foreground">Feels 34°</p>
          </div>
          <p className="mt-1 text-sm font-medium">Thunderstorms · heavy rain</p>
          <p className="text-xs text-muted-foreground">H 29° · L 25°</p>
        </div>
        <CloudLightning className="h-14 w-14 text-primary" />
      </div>

      <div className="grid grid-cols-4 gap-px border-y border-border/70 bg-border/70">
        <Cell icon={Droplets} label="humidity" value="88%" />
        <Cell icon={Wind} label="wind" value="52 km/h" />
        <Cell icon={Gauge} label="pressure" value="978 hPa" />
        <Cell icon={Eye} label="visibility" value="1.2 km" />
        <Cell icon={CloudRain} label="rain today" value="86 mm" />
        <Cell icon={Thermometer} label="UV index" value="1 low" />
        <Cell icon={Sunrise} label="sunrise" value="05:41" />
        <Cell icon={Sunset} label="sunset" value="18:12" />
      </div>

      <div className="p-4">
        <p className="label-mono text-muted-foreground">hourly</p>
        <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
          {hourly.map((h) => {
            const Icon = icons[h.cond];
            return (
              <div
                key={h.time}
                className="flex min-w-14 flex-col items-center gap-1.5 rounded-md bg-secondary/40 px-2.5 py-2.5"
              >
                <span className="label-mono text-muted-foreground">{h.time}</span>
                <Icon className="h-4 w-4 text-primary" />
                <span className="text-sm font-semibold tabular-nums">{h.temp}°</span>
                <span className="text-[11px] text-accent tabular-nums">{h.rain}%</span>
              </div>
            );
          })}
        </div>

        <p className="label-mono mt-4 text-muted-foreground">5-day forecast</p>
        <ul className="mt-2 divide-y divide-border/70">
          {daily.map((d) => {
            const Icon = icons[d.cond];
            return (
              <li key={d.day} className="flex items-center gap-3 py-2.5">
                <span className="w-14 text-sm font-medium">{d.day}</span>
                <Icon className="h-4 w-4 text-primary" />
                <span className="w-10 text-xs tabular-nums text-accent">{d.rain}%</span>
                <div className="h-1.5 flex-1 rounded-full bg-secondary">
                  <div
                    className="h-1.5 rounded-full bg-primary/70"
                    style={{ width: `${(d.hi - 20) * 8}%` }}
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

function Cell({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}) {
  return (
    <div className="flex flex-col items-center gap-1 bg-card p-3">
      <Icon className="h-4 w-4 text-muted-foreground" />
      <span className="text-sm font-semibold">{value}</span>
      <span className="label-mono text-center text-muted-foreground">{label}</span>
    </div>
  );
}
