import { createFileRoute } from "@tanstack/react-router";
import { Radio, Lock, HeartPulse, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Us — Why BeaconMesh Exists" },
      {
        name: "description",
        content:
          "BeaconMesh keeps people connected when towers fall: encrypted Bluetooth mesh messaging, 250 m SOS broadcast, live rescuer maps and an offline emergency AI assistant.",
      },
      { property: "og:title", content: "About Us — Why BeaconMesh Exists" },
      {
        property: "og:description",
        content: "Encrypted Bluetooth mesh built for disasters, when networks go dark.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AboutPage,
});

const pillars = [
  { icon: Radio, title: "No network needed", body: "Phones relay for each other over Bluetooth, hop by hop, up to 3 hops." },
  { icon: Lock, title: "Private by design", body: "Messages are sealed with x25519 keys; relays only carry ciphertext." },
  { icon: HeartPulse, title: "Built for the worst day", body: "SOS, triage guidance and shelter routing work with zero connectivity." },
  { icon: Users, title: "Community powered", body: "The more people running BeaconMesh, the wider the mesh reaches." },
];

function AboutPage() {
  return (
    <AppShell>
      <section className="panel p-5">
        <p className="label-mono text-muted-foreground">about us</p>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight">
          When the towers go dark, the mesh stays lit.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          BeaconMesh was built after seeing families lose contact for days during floods and
          earthquakes. Every phone becomes a relay, so a message can travel through strangers to
          reach the people who can help.
        </p>
      </section>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {pillars.map(({ icon: Icon, title, body }) => (
          <div key={title} className="panel p-4">
            <Icon className="h-5 w-5 text-primary" />
            <p className="mt-2 text-sm font-semibold">{title}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{body}</p>
          </div>
        ))}
      </div>

      <p className="mt-4 text-center text-xs text-muted-foreground">
        BeaconMesh · v1.4.0 · works fully offline
      </p>
    </AppShell>
  );
}
