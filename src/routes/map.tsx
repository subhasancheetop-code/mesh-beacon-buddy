import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { AreaMap } from "@/components/AreaMap";

export const Route = createFileRoute("/map")({
  head: () => ({
    meta: [
      { title: "Live Rescue Map & Offline Navigation | RAVEN" },
      {
        name: "description",
        content:
          "Real Google map of your area with hospitals, refuge camps and danger zones. Download your locality and keep navigating with no internet.",
      },
      { property: "og:title", content: "Live Rescue Map & Offline Navigation" },
      {
        property: "og:description",
        content: "Offline-ready navigation to hospitals and camps, with red, orange, yellow and green danger zones.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MapPage,
});

function MapPage() {
  return (
    <AppShell>
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-lg font-bold">Area map</h1>
          <p className="label-mono text-muted-foreground">google map · offline ready</p>
        </div>
      </div>

      <div className="mt-3">
        <AreaMap />
      </div>
    </AppShell>
  );
}
