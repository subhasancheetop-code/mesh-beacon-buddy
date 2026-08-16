import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Check, Download, Languages } from "lucide-react";
import { AppShell } from "@/components/AppShell";

export const Route = createFileRoute("/language")({
  head: () => ({
    meta: [
      { title: "Language — Offline Language Packs | BeaconMesh" },
      {
        name: "description",
        content:
          "Pick your language and download offline packs so the app, SOS labels and the emergency AI assistant work without any network.",
      },
      { property: "og:title", content: "Language — Offline Language Packs" },
      {
        property: "og:description",
        content: "Downloadable language packs that keep the app usable with no network.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LanguagePage,
});

const langs = [
  { code: "en", name: "English", native: "English", installed: true },
  { code: "hi", name: "Hindi", native: "हिन्दी", installed: true },
  { code: "bn", name: "Bengali", native: "বাংলা", installed: false },
  { code: "ta", name: "Tamil", native: "தமிழ்", installed: false },
  { code: "mr", name: "Marathi", native: "मराठी", installed: false },
  { code: "es", name: "Spanish", native: "Español", installed: false },
];

function LanguagePage() {
  const [active, setActive] = useState("en");

  return (
    <AppShell>
      <h1 className="flex items-center gap-2 font-display text-2xl font-bold tracking-tight">
        <Languages className="h-6 w-6 text-primary" /> Language
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Packs are stored on device so they work with zero connectivity.
      </p>

      <ul className="panel mt-4 divide-y divide-border/70">
        {langs.map((l) => (
          <li key={l.code}>
            <button
              onClick={() => l.installed && setActive(l.code)}
              className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-secondary/40"
            >
              <span>
                <span className="block text-sm font-medium">{l.native}</span>
                <span className="label-mono block text-muted-foreground">{l.name}</span>
              </span>
              {active === l.code ? (
                <Check className="h-4 w-4 text-primary" />
              ) : l.installed ? (
                <span className="label-mono text-muted-foreground">installed</span>
              ) : (
                <span className="label-mono flex items-center gap-1 text-accent">
                  <Download className="h-3.5 w-3.5" /> 4 MB
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </AppShell>
  );
}
