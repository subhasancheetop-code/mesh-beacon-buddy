import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Radio, BellRing, Lock, BatteryLow, Share2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Relay, Privacy & Power | BeaconMesh" },
      {
        name: "description",
        content:
          "Control mesh relaying, SOS alerts, encryption, location sharing and battery saver for offline Bluetooth mesh communication.",
      },
      { property: "og:title", content: "Settings — Relay, Privacy & Power" },
      {
        property: "og:description",
        content: "Tune relaying, alerts, privacy and battery use for the mesh.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

const toggles = [
  { icon: Radio, label: "Relay for others", note: "Forward neighbours' messages up to 3 hops", on: true },
  { icon: BellRing, label: "SOS alerts", note: "Loud alarm when anyone nearby broadcasts SOS", on: true },
  { icon: Lock, label: "Require key verification", note: "Only chat with verified peers", on: false },
  { icon: Share2, label: "Share live location", note: "Visible to rescuers on the map", on: true },
  { icon: BatteryLow, label: "Battery saver", note: "Slower scans below 20% battery", on: true },
];

function SettingsPage() {
  const [radius, setRadius] = useState([250]);

  return (
    <AppShell>
      <h1 className="font-display text-2xl font-bold tracking-tight">Settings</h1>
      <p className="mt-1 text-sm text-muted-foreground">All settings apply offline, instantly.</p>

      <section className="panel mt-4 divide-y divide-border/70">
        {toggles.map(({ icon: Icon, label, note, on }) => (
          <div key={label} className="flex items-center justify-between gap-4 p-4">
            <div className="flex items-start gap-3">
              <Icon className="mt-0.5 h-5 w-5 text-primary" />
              <div>
                <p className="text-sm font-medium">{label}</p>
                <p className="text-xs text-muted-foreground">{note}</p>
              </div>
            </div>
            <Switch defaultChecked={on} />
          </div>
        ))}
      </section>

      <section className="panel mt-4 p-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium">SOS broadcast radius</p>
          <span className="label-mono text-primary">{radius[0]} m</span>
        </div>
        <Slider
          className="mt-4"
          value={radius}
          onValueChange={setRadius}
          min={50}
          max={500}
          step={10}
        />
        <p className="mt-2 text-xs text-muted-foreground">
          Larger radius reaches more people but drains battery faster.
        </p>
      </section>
    </AppShell>
  );
}
