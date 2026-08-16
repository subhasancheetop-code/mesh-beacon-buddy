import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Check, Moon, Sun, Contrast, Type } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Slider } from "@/components/ui/slider";

export const Route = createFileRoute("/appearance")({
  head: () => ({
    meta: [
      { title: "Appearance — Theme & Readability | BeaconMesh" },
      {
        name: "description",
        content:
          "Choose a dark, night-vision or high-contrast theme and adjust text size so alerts stay readable in low light and emergencies.",
      },
      { property: "og:title", content: "Appearance — Theme & Readability" },
      {
        property: "og:description",
        content: "Dark, night-vision and high-contrast themes with adjustable text size.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AppearancePage,
});

const themes = [
  { id: "dark", label: "Tactical dark", note: "Default · lowest glare", icon: Moon },
  { id: "night", label: "Night vision", note: "Red-shifted for darkness", icon: Sun },
  { id: "contrast", label: "High contrast", note: "Maximum legibility", icon: Contrast },
];

function AppearancePage() {
  const [theme, setTheme] = useState("dark");
  const [size, setSize] = useState([100]);

  return (
    <AppShell>
      <h1 className="font-display text-2xl font-bold tracking-tight">Appearance</h1>
      <p className="mt-1 text-sm text-muted-foreground">Tuned for low light and low battery.</p>

      <section className="mt-4 space-y-3">
        {themes.map(({ id, label, note, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTheme(id)}
            className={`panel flex w-full items-center justify-between p-4 text-left transition-colors ${
              theme === id ? "border-primary/60 bg-primary/10" : "hover:border-primary/30"
            }`}
          >
            <span className="flex items-center gap-3">
              <Icon className="h-5 w-5 text-primary" />
              <span>
                <span className="block text-sm font-medium">{label}</span>
                <span className="label-mono block text-muted-foreground">{note}</span>
              </span>
            </span>
            {theme === id && <Check className="h-4 w-4 text-primary" />}
          </button>
        ))}
      </section>

      <section className="panel mt-4 p-4">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 text-sm font-medium">
            <Type className="h-4 w-4 text-accent" /> Text size
          </p>
          <span className="label-mono text-primary">{size[0]}%</span>
        </div>
        <Slider className="mt-4" value={size} onValueChange={setSize} min={80} max={160} step={10} />
      </section>
    </AppShell>
  );
}
