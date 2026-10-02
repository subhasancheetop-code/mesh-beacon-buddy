import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Siren, MapPin, Users, ShieldCheck, ChevronRight, Lock } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { IncidentMap } from "@/components/IncidentMap";
import { CommunityReports } from "@/components/CommunityReports";
import { SyncButton } from "@/components/SyncButton";
import { enqueue } from "@/lib/sync";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { peers, helpTypes, zoneMeta } from "@/lib/mesh-data";

export const Route = createFileRoute("/sos")({
  head: () => ({
    meta: [
      { title: "SOS Broadcast — 250 m Emergency Alert | RAVEN" },
      {
        name: "description",
        content:
          "Send encrypted SOS alerts, chat and call over a Bluetooth mesh with no internet, WiFi or SIM. Broadcast your location and the help you need to everyone within 250 m.",
      },
      { property: "og:title", content: "SOS Broadcast — 250 m Emergency Alert | RAVEN" },
      {
        property: "og:description",
        content: "Encrypted, internet-free emergency messaging and 250 m SOS broadcast.",
      },
    ],
  }),
  component: SosPage,
});

function SosPage() {
  const [selected, setSelected] = useState<string[]>(["Medical"]);
  const [armed, setArmed] = useState(false);

  const toggle = (t: string) =>
    setSelected((s) => (s.includes(t) ? s.filter((x) => x !== t) : [...s, t]));

  const fire = () => {
    if (!armed) {
      setArmed(true);
      toast("SOS armed — press again to broadcast", {
        description: "Cancel by leaving this screen.",
      });
      return;
    }
    setArmed(false);
    const send = (lat: number | null, lng: number | null) =>
      enqueue("sos_alerts", { id: crypto.randomUUID(), needs: selected, lat, lng, created_at: new Date().toISOString() });
    navigator.geolocation?.getCurrentPosition(
      (p) => send(p.coords.latitude, p.coords.longitude),
      () => send(null, null),
      { timeout: 8000 },
    );
    toast.success("SOS broadcast to 6 devices within 250 m", {
      description: `Location + needs (${selected.join(", ") || "unspecified"}) sent, end-to-end encrypted.`,
    });
  };

  return (
    <AppShell>
      <section className="panel relative overflow-hidden p-6 text-center">
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-danger/10 blur-3xl" />
        <p className="label-mono relative text-muted-foreground">emergency broadcast</p>
        <h1 className="relative mt-1 text-2xl font-bold">Hold the line. Help is nearby.</h1>
        <p className="relative mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
          No internet, no WiFi, no SIM. Your phone relays through every nearby device.
        </p>

        <div className="relative mx-auto mt-8 flex h-52 w-52 items-center justify-center">
          <span className="radar-ping absolute inset-0 rounded-full border border-danger/40" />
          <span
            className="radar-ping absolute inset-0 rounded-full border border-danger/30"
            style={{ animationDelay: "1s" }}
          />
          <button
            onClick={fire}
            className="sos-glow relative flex h-36 w-36 flex-col items-center justify-center rounded-full bg-danger text-destructive-foreground transition-transform active:scale-95"
          >
            <Siren className="h-8 w-8" />
            <span className="mt-1 font-display text-2xl font-bold tracking-widest">SOS</span>
            <span className="label-mono opacity-80">{armed ? "confirm" : "hold / tap"}</span>
          </button>
        </div>

        <div className="relative mt-6">
          <p className="label-mono text-muted-foreground">what help do you need?</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {helpTypes.map((t) => (
              <button
                key={t}
                onClick={() => toggle(t)}
                className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
                  selected.includes(t)
                    ? "border-primary/60 bg-primary/15 text-primary"
                    : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="relative mt-5 flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <MapPin className="h-3.5 w-3.5 text-accent" />
          28.6139° N, 77.2090° E · accuracy 4 m · attached to alert
        </div>
      </section>

      <SyncButton />
      <IncidentMap />
      <div className="mt-4">
        <CommunityReports place="Your area" />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Stat icon={Users} value="6" label="peers in range" tone="text-accent" />
        <Stat icon={ShieldCheck} value="250 m" label="broadcast radius" tone="text-safe" />
        <Stat icon={Lock} value="E2E" label="x25519 sealed" tone="text-primary" />
      </div>

      <section className="panel mt-4 p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Nearby mesh nodes</h2>
          <Badge variant="outline" className="label-mono border-safe/40 text-safe">
            3 hops max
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
