import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Siren, MapPin, Users, ShieldCheck, ChevronRight, Lock, Mic } from "lucide-react";
import { getAddress } from "@/lib/address.functions";
import { loadMedicalProfile, ageFromDob } from "@/lib/medical-profile";
import { AppShell } from "@/components/AppShell";
import { CommunityReports } from "@/components/CommunityReports";
import { SupplyRequests } from "@/components/SupplyRequests";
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
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SosPage,
});

type AlertDetails = {
  address: string | null;
  ip: string | null;
  battery: number | null;
  charging: boolean | null;
  medical: Record<string, string>;
};

async function gatherDetails(lat: number | null, lng: number | null): Promise<AlertDetails> {
  const [address, ip, batt] = await Promise.all([
    lat != null && lng != null
      ? getAddress({ data: { lat, lng } }).then((r) => r.address).catch(() => null)
      : Promise.resolve(null),
    fetch("https://api.ipify.org?format=json")
      .then((r) => r.json())
      .then((j: { ip?: string }) => j.ip ?? null)
      .catch(() => null),
    (async () => {
      try {
        const nav = navigator as Navigator & {
          getBattery?: () => Promise<{ level: number; charging: boolean }>;
        };
        const b = await nav.getBattery?.();
        return b ? { level: Math.round(b.level * 100), charging: b.charging } : null;
      } catch {
        return null;
      }
    })(),
  ]);
  const p = loadMedicalProfile();
  const medical: Record<string, string> = {};
  const keys = ["fullName", "dob", "bloodGroup", "gender", "allergies", "conditions", "medications", "chronic", "disabilities", "notes", "doctorPhone"] as const;
  for (const k of keys) if (p[k]) medical[k] = p[k];
  if (p.dob) medical["age"] = ageFromDob(p.dob);
  const c = p.contacts?.[0];
  if (c?.name) medical["emergencyContact"] = `${c.name} ${c.phone ?? ""}`.trim();
  return { address, ip, battery: batt?.level ?? null, charging: batt?.charging ?? null, medical };
}

function getPosition(): Promise<{ lat: number | null; lng: number | null }> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve({ lat: null, lng: null });
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => resolve({ lat: null, lng: null }),
      { timeout: 8000, enableHighAccuracy: true },
    );
  });
}

function blobToDataUrl(b: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = rej;
    r.readAsDataURL(b);
  });
}

function SosPage() {
  const [selected, setSelected] = useState<string[]>(["Medical"]);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [sending, setSending] = useState(false);
  const [last, setLast] = useState<(AlertDetails & { lat: number | null; lng: number | null; kind: string }) | null>(null);
  const holdTimer = useRef<number | null>(null);
  const tickTimer = useRef<number | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const didHold = useRef(false);

  const toggle = (t: string) =>
    setSelected((s) => (s.includes(t) ? s.filter((x) => x !== t) : [...s, t]));

  const sendAlert = async (kind: "text" | "voice", audio?: string) => {
    setSending(true);
    const { lat, lng } = await getPosition();
    const details = await gatherDetails(lat, lng);
    const message = [
      `SOS — needs: ${selected.join(", ") || "unspecified"}`,
      details.address && `Address: ${details.address}`,
      details.medical["bloodGroup"] && `Blood group: ${details.medical["bloodGroup"]}`,
      details.battery != null && `Battery: ${details.battery}%`,
    ].filter(Boolean).join(" · ");
    enqueue("sos_alerts", {
      id: crypto.randomUUID(),
      needs: selected,
      message,
      lat,
      lng,
      kind,
      audio: audio ?? null,
      details,
      created_at: new Date().toISOString(),
    });
    setLast({ ...details, lat, lng, kind });
    setSending(false);
    toast.success(kind === "voice" ? "Voice SOS sent to rescuers" : "SOS alert sent to rescuers", {
      description: "Location, address, medical info and battery attached. Uploads when online.",
    });
  };

  const startRecording = async () => {
    didHold.current = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunks.current = [];
      mr.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks.current, { type: mr.mimeType || "audio/webm" });
        if (blob.size < 500) {
          toast.error("Recording too short");
          return;
        }
        void sendAlert("voice", await blobToDataUrl(blob));
      };
      mr.start();
      recorder.current = mr;
      setRecording(true);
      setSeconds(0);
      tickTimer.current = window.setInterval(() => {
        setSeconds((s) => {
          if (s + 1 >= 60) stopRecording();
          return s + 1;
        });
      }, 1000);
    } catch {
      toast.error("Microphone not available", { description: "Allow microphone access to send voice SOS." });
    }
  };

  const stopRecording = () => {
    if (tickTimer.current) window.clearInterval(tickTimer.current);
    tickTimer.current = null;
    if (recorder.current?.state === "recording") recorder.current.stop();
    recorder.current = null;
    setRecording(false);
  };

  const onDown = () => {
    didHold.current = false;
    holdTimer.current = window.setTimeout(() => void startRecording(), 500);
  };
  const onUp = () => {
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
    holdTimer.current = null;
    if (didHold.current) stopRecording();
    else if (!sending) void sendAlert("text");
  };
  const onLeave = () => {
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
    holdTimer.current = null;
    if (recording) stopRecording();
  };

  return (
    <AppShell>
      <section className="panel relative overflow-hidden p-6 text-center">
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-danger/10 blur-3xl" />
        <p className="label-mono relative text-muted-foreground">emergency broadcast</p>
        <h1 className="relative mt-1 text-2xl font-bold">Hold the line. Help is nearby.</h1>
        <p className="relative mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
          Pick what you need, then tap SOS to send a text alert — or hold it to record a voice message.
        </p>

        <div className="relative mx-auto mt-8 flex h-52 w-52 items-center justify-center">
          <span className="radar-ping absolute inset-0 rounded-full border border-danger/40" />
          <span
            className="radar-ping absolute inset-0 rounded-full border border-danger/30"
            style={{ animationDelay: "1s" }}
          />
          <button
            onPointerDown={onDown}
            onPointerUp={onUp}
            onPointerLeave={onLeave}
            onContextMenu={(e) => e.preventDefault()}
            disabled={sending}
            aria-label="SOS: tap to send alert, hold to record voice message"
            className={`sos-glow relative flex h-36 w-36 select-none touch-none flex-col items-center justify-center rounded-full bg-danger text-destructive-foreground transition-transform active:scale-95 ${recording ? "scale-110" : ""}`}
          >
            {recording ? <Mic className="h-8 w-8 animate-pulse" /> : <Siren className="h-8 w-8" />}
            <span className="mt-1 font-display text-2xl font-bold tracking-widest">
              {recording ? `0:${String(seconds).padStart(2, "0")}` : "SOS"}
            </span>
            <span className="label-mono opacity-80">
              {sending ? "sending…" : recording ? "release to send" : "tap · hold"}
            </span>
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
          Location, address, IP, medical info and battery are attached to every alert
        </div>

        {last && (
          <div className="relative mt-4 rounded-lg border border-border bg-secondary/40 p-3 text-left text-xs">
            <p className="label-mono text-muted-foreground">
              last {last.kind === "voice" ? "voice" : "text"} alert sent
            </p>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
              <dt className="text-muted-foreground">Location</dt>
              <dd>{last.lat != null && last.lng != null ? `${last.lat.toFixed(5)}, ${last.lng.toFixed(5)}` : "Unavailable"}</dd>
              <dt className="text-muted-foreground">Address</dt>
              <dd>{last.address ?? "Unavailable"}</dd>
              <dt className="text-muted-foreground">IP address</dt>
              <dd>{last.ip ?? "Unavailable (offline)"}</dd>
              <dt className="text-muted-foreground">Battery</dt>
              <dd>{last.battery != null ? `${last.battery}%${last.charging ? " (charging)" : ""}` : "Not supported on this device"}</dd>
              <dt className="text-muted-foreground">Medical</dt>
              <dd>
                {Object.keys(last.medical).length
                  ? [last.medical["fullName"], last.medical["bloodGroup"] && `Blood ${last.medical["bloodGroup"]}`, last.medical["allergies"] && `Allergies: ${last.medical["allergies"]}`, last.medical["conditions"]].filter(Boolean).join(" · ")
                  : "No profile saved"}
              </dd>
            </dl>
          </div>
        )}
      </section>

      <SyncButton />
      <SupplyRequests place="Your area" />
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
