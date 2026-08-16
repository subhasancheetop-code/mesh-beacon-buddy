import { createFileRoute, Link } from "@tanstack/react-router";
import { UserRound, ShieldCheck, Radio, Heart, Phone, QrCode, ChevronRight } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Your Profile — Mesh ID & Emergency Info | BeaconMesh" },
      {
        name: "description",
        content:
          "Manage your mesh identity, encryption key, blood group, medical notes and emergency contacts that are shared automatically with an SOS.",
      },
      { property: "og:title", content: "Your Profile — Mesh ID & Emergency Info" },
      {
        property: "og:description",
        content: "Mesh identity, encryption key and emergency medical details.",
      },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  return (
    <AppShell>
      <section className="panel flex items-center gap-4 p-5">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/15 ring-1 ring-primary/40">
          <UserRound className="h-7 w-7 text-primary" />
        </span>
        <div>
          <h1 className="font-display text-xl font-bold tracking-tight">Aditya Sharma</h1>
          <p className="label-mono text-muted-foreground">node id · BM-7F2A-91C4</p>
          <Badge variant="outline" className="label-mono mt-2 border-safe/40 text-safe">
            verified civilian
          </Badge>
        </div>
      </section>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Row icon={Heart} label="Blood group" value="O+" />
        <Row icon={ShieldCheck} label="Medical notes" value="Asthma · inhaler in bag" />
        <Row icon={Phone} label="Emergency contact" value="Maa · +91 98••• ••210" />
        <Row icon={Radio} label="Relay mode" value="On · forwards for 3 hops" />
      </div>

      <section className="panel mt-4 flex items-center justify-between gap-3 p-4">
        <div>
          <p className="label-mono text-muted-foreground">encryption key</p>
          <p className="mt-1 break-all font-mono text-xs">x25519:9f4c…a71b</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Share in person so peers can verify you offline.
          </p>
        </div>
        <Button variant="secondary" size="icon" aria-label="Show key QR">
          <QrCode className="h-4 w-4" />
        </Button>
      </section>

      <Link
        to="/settings"
        className="panel mt-4 flex items-center justify-between p-4 transition-colors hover:border-primary/40"
      >
        <span className="text-sm font-medium">Settings</span>
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
      </Link>
    </AppShell>
  );
}

function Row({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}) {
  return (
    <div className="panel flex items-center gap-3 p-4">
      <Icon className="h-5 w-5 text-accent" />
      <div>
        <p className="label-mono text-muted-foreground">{label}</p>
        <p className="text-sm font-medium">{value}</p>
      </div>
    </div>
  );
}
