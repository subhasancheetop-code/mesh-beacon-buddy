import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import {
  Users,
  SignalHigh,
  Siren,
  UserRound,
  ChevronRight,
  Radio,
  BatteryMedium,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { isSetupComplete } from "@/lib/medical-profile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CyclonePredictionMap } from "@/components/CyclonePredictionMap";
import { WeatherPanel } from "@/components/WeatherPanel";
import { peers, zoneMeta } from "@/lib/mesh-data";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getLiveWeather, getStormIntel } from "@/lib/weather.functions";
import { useLocation, FALLBACK_LOCATION } from "@/hooks/use-location";

function LiveSkeleton({ label }: { label: string }) {
  return (
    <div className="panel grid h-56 place-items-center p-6 text-center">
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}



export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "RAVEN Home — Cyclone Forecast & Mesh Status" },
      {
        name: "description",
        content:
          "Track cyclone movement, formation signals, damage risk, local weather and nearby Bluetooth mesh peers with RAVEN.",
      },
      { property: "og:title", content: "RAVEN Cyclone Forecast & Mesh Status" },
      {
        property: "og:description",
        content: "Cyclone intelligence, local weather and emergency mesh connectivity in one operational view.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const signalBars = [40, 62, 84, 100, 76];

function Home() {
  const navigate = useNavigate();
  const direct = peers.filter((p) => p.hops === 1).length;
  const relayed = peers.length - direct;
  const { effective } = useLocation();
  const point = effective ?? FALLBACK_LOCATION;
  const weatherFn = useServerFn(getLiveWeather);
  const stormFn = useServerFn(getStormIntel);

  const live = useQuery({
    queryKey: ["live-weather", point.lat.toFixed(2), point.lng.toFixed(2)],
    enabled: effective !== null,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const [weather, storm] = await Promise.all([
        weatherFn({ data: point }),
        stormFn({ data: point }),
      ]);
      return { weather, storm };
    },
  });


  useEffect(() => {
    if (!isSetupComplete()) {
      void navigate({ to: "/setup" });
    }
  }, [navigate]);

  return (
    <AppShell>
      <section className="panel relative overflow-hidden p-5">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <p className="label-mono text-muted-foreground">mesh status</p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight">Strong signal</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Connected without internet, WiFi or SIM.
            </p>
          </div>
          <Link
            to="/profile"
            className="flex items-center gap-2 rounded-full border border-border/70 bg-secondary/40 py-1.5 pl-1.5 pr-3 transition-colors hover:border-primary/40"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/15 ring-1 ring-primary/40">
              <UserRound className="h-3.5 w-3.5 text-primary" />
            </span>
            <span className="label-mono">You</span>
          </Link>
        </div>

        <div className="relative mt-5 flex items-end gap-1.5">
          {signalBars.map((h, i) => (
            <span
              key={i}
              className="flex-1 rounded-t bg-safe/70"
              style={{ height: `${h * 0.6}px` }}
            />
          ))}
        </div>
        <div className="relative mt-2 flex items-center justify-between text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <SignalHigh className="h-4 w-4 text-safe" /> −58 dBm · excellent
          </span>
          <span className="label-mono">3 hops max · 250 m</span>
        </div>
      </section>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <Stat icon={Users} value={String(peers.length + 12)} label="in mesh" tone="text-primary" />
        <Stat icon={Radio} value={String(direct)} label="direct peers" tone="text-safe" />
        <Stat icon={BatteryMedium} value={String(relayed)} label="via relay" tone="text-accent" />
      </div>

      <div className="mt-4">
        {live.isLoading || !live.data ? (
          <LiveSkeleton label={live.isError ? "Live weather unavailable right now." : "Getting live storm and weather data…"} />
        ) : (
          <>
            <CyclonePredictionMap storm={live.data.storm} weather={live.data.weather} center={point} />
            <div className="mt-4">
              <WeatherPanel weather={live.data.weather} />
            </div>
          </>
        )}
      </div>



      <section className="panel mt-4 flex items-center justify-between gap-3 border-danger/40 p-4">
        <div>
          <p className="label-mono text-muted-foreground">emergency</p>
          <p className="mt-1 font-display text-lg font-bold text-danger">Broadcast an SOS</p>
          <p className="text-xs text-muted-foreground">
            Alerts every device within 250 m with your location and needs.
          </p>
        </div>
        <Button asChild variant="destructive">
          <Link to="/sos">
            <Siren className="h-4 w-4" /> SOS
          </Link>
        </Button>
      </section>

      <section className="panel mt-4 p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Connected peers</h2>
          <Badge variant="outline" className="label-mono border-safe/40 text-safe">
            {peers.length} nearby
          </Badge>
        </div>
        <ul className="mt-3 divide-y divide-border/70">
          {peers.map((p) => (
            <li key={p.id} className="flex items-center justify-between py-2.5">
              <div>
                <p className="text-sm font-medium">{p.name}</p>
                <p className="label-mono text-muted-foreground">
                  {p.role} · {p.hops} hop{p.hops > 1 ? "s" : ""} · {p.distance} m
                </p>
              </div>
              <span
                className={`text-xs tabular-nums ${p.battery < 20 ? "text-danger" : "text-muted-foreground"}`}
              >
                {p.battery}%
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel mt-4 flex items-center justify-between gap-3 p-4">
        <div>
          <p className="label-mono text-muted-foreground">your zone</p>
          <p className={`mt-1 font-display text-lg font-bold ${zoneMeta.orange.text}`}>
            Sector 6 — High risk
          </p>
          <p className="text-xs text-muted-foreground">Gas leak reported. Move west to Sector 11.</p>
        </div>
        <Button asChild variant="secondary">
          <Link to="/map">
            Open map <ChevronRight className="h-4 w-4" />
          </Link>
        </Button>
      </section>
    </AppShell>
  );
}


function Stat({
  icon: Icon,
  value,
  label,
  tone,
}: {
  icon: React.ElementType;
  value: string;
  label: string;
  tone: string;
}) {
  return (
    <div className="panel flex items-center gap-3 p-3.5">
      <Icon className={`h-5 w-5 ${tone}`} />
      <div>
        <p className="font-display text-lg font-bold leading-none">{value}</p>
        <p className="label-mono text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}
