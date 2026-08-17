import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Check, Moon, Sun, Type, Palette } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Slider } from "@/components/ui/slider";
import { accentThemes, useTheme, type Mode } from "@/lib/theme";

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

const modes: { id: Mode; label: string; note: string; icon: typeof Sun }[] = [
  { id: "light", label: "Light mode", note: "Bright daylight legibility", icon: Sun },
  { id: "dark", label: "Dark mode", note: "Low glare · saves battery", icon: Moon },
];

function AppearancePage() {
  const [size, setSize] = useState([100]);
  const { accent, mode, setAccent, setMode } = useTheme();

  return (
    <AppShell>
      <h1 className="font-display text-2xl font-bold tracking-tight">Appearance</h1>
      <p className="mt-1 text-sm text-muted-foreground">Tuned for low light and low battery.</p>

      <section className="mt-4">
        <p className="label-mono text-muted-foreground">Colour theme</p>
        <div className="mt-3 space-y-3">
          {accentThemes.map(({ id, label, note, swatch }) => (
            <button
              key={id}
              onClick={() => setAccent(id)}
              aria-pressed={accent === id}
              className={`panel flex w-full items-center justify-between gap-3 p-4 text-left transition-colors ${
                accent === id ? "border-primary/60 bg-primary/10" : "hover:border-primary/30"
              }`}
            >
              <span className="flex items-center gap-3">
                <Palette className="h-5 w-5 text-primary" />
                <span>
                  <span className="block text-sm font-medium">{label}</span>
                  <span className="label-mono block text-muted-foreground">{note}</span>
                </span>
              </span>
              <span className="flex items-center gap-2">
                <span className="flex">
                  {swatch.map((c) => (
                    <span
                      key={c}
                      style={{ backgroundColor: c }}
                      className="-ml-1.5 h-5 w-5 rounded-full border border-background first:ml-0"
                    />
                  ))}
                </span>
                {accent === id && <Check className="h-4 w-4 text-primary" />}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="mt-6">
        <p className="label-mono text-muted-foreground">Mode</p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {modes.map(({ id, label, note, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setMode(id)}
              aria-pressed={mode === id}
              className={`panel flex flex-col items-start gap-2 p-4 text-left transition-colors ${
                mode === id ? "border-primary/60 bg-primary/10" : "hover:border-primary/30"
              }`}
            >
              <span className="flex w-full items-center justify-between">
                <Icon className="h-5 w-5 text-primary" />
                {mode === id && <Check className="h-4 w-4 text-primary" />}
              </span>
              <span className="block text-sm font-medium">{label}</span>
              <span className="label-mono block text-muted-foreground">{note}</span>
            </button>
          ))}
        </div>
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
