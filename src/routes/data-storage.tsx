import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  HardDrive,
  MessageSquare,
  Map as MapIcon,
  Languages,
  Database,
  Image as ImageIcon,
  Trash2,
  Download,
  Bluetooth,
  Wifi,
  Signal,
  RotateCcw,
  PhoneCall,
  Activity,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/data-storage")({
  head: () => ({
    meta: [
      { title: "Data & Storage — Offline Storage and Network Usage | RAVEN" },
      {
        name: "description",
        content:
          "See how much space RAVEN uses for messages, offline maps, language packs, cache and media, and track Bluetooth mesh, Wi-Fi and mobile-data usage.",
      },
      { property: "og:title", content: "Data & Storage — Storage and Network Usage" },
      {
        property: "og:description",
        content: "Manage offline storage and review Bluetooth, Wi-Fi and mobile-data usage.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DataStoragePage,
});

type StorageKey = "messages" | "maps" | "languages" | "cache" | "media";

const initialStorage: Record<StorageKey, number> = {
  messages: 42,
  maps: 610,
  languages: 128,
  cache: 86,
  media: 254,
};

const storageMeta: {
  key: StorageKey;
  label: string;
  note: string;
  icon: React.ElementType;
}[] = [
  { key: "messages", label: "Messages", note: "Encrypted threads & SOS log", icon: MessageSquare },
  { key: "maps", label: "Offline maps", note: "Tiles, zones, hospitals & camps", icon: MapIcon },
  { key: "languages", label: "Language packs", note: "3 packs installed", icon: Languages },
  { key: "cache", label: "Cached data", note: "Peer lists, routes, previews", icon: Database },
  { key: "media", label: "Media & files", note: "Photos and voice notes", icon: ImageIcon },
];

const DEVICE_FREE_MB = 4820;

function mb(v: number) {
  return v >= 1024 ? `${(v / 1024).toFixed(2)} GB` : `${Math.round(v)} MB`;
}

type NetKey = "messaging" | "calls" | "maps" | "background";

type NetRow = {
  key: NetKey;
  label: string;
  icon: React.ElementType;
  bluetooth: number;
  wifi: number;
  cellular: number;
};

const initialNetwork: NetRow[] = [
  { key: "messaging", label: "Messaging", icon: MessageSquare, bluetooth: 18.4, wifi: 2.1, cellular: 0.6 },
  { key: "calls", label: "Voice calls", icon: PhoneCall, bluetooth: 41.2, wifi: 5.4, cellular: 0 },
  { key: "maps", label: "Maps & downloads", icon: MapIcon, bluetooth: 3.2, wifi: 384.5, cellular: 22.8 },
  { key: "background", label: "Background sync", icon: Activity, bluetooth: 9.7, wifi: 12.3, cellular: 1.4 },
];

function DataStoragePage() {
  const [storage, setStorage] = useState(initialStorage);
  const [network, setNetwork] = useState(initialNetwork);

  const total = Object.values(storage).reduce((a, b) => a + b, 0);

  const clear = (keys: StorageKey[], message: string) => {
    setStorage((s) => {
      const next = { ...s };
      keys.forEach((k) => (next[k] = 0));
      return next;
    });
    toast.success(message);
  };

  const netTotals = network.reduce(
    (acc, r) => ({
      bluetooth: acc.bluetooth + r.bluetooth,
      wifi: acc.wifi + r.wifi,
      cellular: acc.cellular + r.cellular,
    }),
    { bluetooth: 0, wifi: 0, cellular: 0 },
  );
  const netTotal = netTotals.bluetooth + netTotals.wifi + netTotals.cellular;

  return (
    <AppShell>
      <h1 className="flex items-center gap-2 font-display text-2xl font-bold tracking-tight">
        <HardDrive className="h-6 w-6 text-primary" /> Data &amp; Storage
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Everything here lives on your device. Nothing is uploaded.
      </p>

      <Tabs defaultValue="storage" className="mt-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="storage">Storage</TabsTrigger>
          <TabsTrigger value="network">Network usage</TabsTrigger>
        </TabsList>

        <TabsContent value="storage" className="mt-4 space-y-4">
          <section className="panel p-4">
            <div className="flex items-end justify-between">
              <div>
                <p className="label-mono text-muted-foreground">Total used by RAVEN</p>
                <p className="font-display text-3xl font-bold tracking-tight">{mb(total)}</p>
              </div>
              <p className="label-mono text-muted-foreground">{mb(DEVICE_FREE_MB)} free</p>
            </div>
            <Progress className="mt-3" value={(total / (total + DEVICE_FREE_MB)) * 100} />
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
              {storageMeta.map((m) => (
                <span key={m.key} className="label-mono text-muted-foreground">
                  {m.label} {mb(storage[m.key])}
                </span>
              ))}
            </div>
          </section>

          <section className="panel divide-y divide-border/70">
            {storageMeta.map(({ key, label, note, icon: Icon }) => (
              <div key={key} className="flex items-center justify-between gap-4 p-4">
                <div className="flex items-start gap-3">
                  <Icon className="mt-0.5 h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm font-medium">{label}</p>
                    <p className="text-xs text-muted-foreground">{note}</p>
                  </div>
                </div>
                <span className="label-mono text-primary">{mb(storage[key])}</span>
              </div>
            ))}
          </section>

          <section className="panel space-y-2 p-4">
            <p className="text-sm font-medium">Manage</p>
            <p className="text-xs text-muted-foreground">
              Deleting offline maps or language packs can leave you without help when the mesh is
              your only link.
            </p>
            <div className="grid gap-2 pt-2 sm:grid-cols-2">
              <ConfirmButton
                label="Clear cache"
                icon={RotateCcw}
                title="Clear cached data?"
                description="Peer lists, route previews and thumbnails will be rebuilt as you use RAVEN. Messages and maps are untouched."
                onConfirm={() => clear(["cache"], "Cache cleared")}
              />
              <Button variant="secondary" onClick={() => toast("Downloads manager opened")}>
                <Download className="h-4 w-4" /> Manage downloads
              </Button>
              <ConfirmButton
                destructive
                label="Delete offline maps"
                icon={MapIcon}
                title="Delete offline maps?"
                description="You will lose offline navigation, danger zones, hospital and refuge camp pins until you download them again — which needs a connection."
                onConfirm={() => clear(["maps"], "Offline maps deleted")}
              />
              <ConfirmButton
                destructive
                label="Delete language packs"
                icon={Languages}
                title="Delete downloaded languages?"
                description="Only English stays available offline. Other packs must be re-downloaded with a connection."
                onConfirm={() => clear(["languages"], "Language packs deleted")}
              />
              <ConfirmButton
                destructive
                label="Delete cached files"
                icon={Trash2}
                title="Delete cached files and media?"
                description="Cached data plus photos and voice notes received over the mesh will be permanently removed from this device."
                onConfirm={() => clear(["cache", "media"], "Cached files deleted")}
              />
            </div>
          </section>
        </TabsContent>

        <TabsContent value="network" className="mt-4 space-y-4">
          <section className="panel p-4">
            <p className="label-mono text-muted-foreground">Current period · since 1 Aug</p>
            <p className="font-display text-3xl font-bold tracking-tight">{netTotal.toFixed(1)} MB</p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              <Channel
                icon={Bluetooth}
                label="Bluetooth mesh"
                note="free · offline"
                value={netTotals.bluetooth}
                tone="text-safe"
              />
              <Channel
                icon={Wifi}
                label="Wi-Fi"
                note="unmetered"
                value={netTotals.wifi}
                tone="text-primary"
              />
              <Channel
                icon={Signal}
                label="Mobile data"
                note="metered"
                value={netTotals.cellular}
                tone="text-accent"
              />
            </div>
          </section>

          <section className="panel divide-y divide-border/70">
            {network.map(({ key, label, icon: Icon, bluetooth, wifi, cellular }) => (
              <div key={key} className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Icon className="h-5 w-5 text-primary" />
                    <p className="text-sm font-medium">{label}</p>
                  </div>
                  <span className="label-mono text-muted-foreground">
                    {(bluetooth + wifi + cellular).toFixed(1)} MB
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                  <span className="label-mono text-safe">mesh {bluetooth.toFixed(1)} MB</span>
                  <span className="label-mono text-primary">wifi {wifi.toFixed(1)} MB</span>
                  <span className="label-mono text-accent">cellular {cellular.toFixed(1)} MB</span>
                </div>
              </div>
            ))}
          </section>

          <div className="panel p-4">
            <ConfirmButton
              destructive
              full
              label="Reset usage statistics"
              icon={RotateCcw}
              title="Reset usage statistics?"
              description="All counters return to zero and a new period starts today. Your messages, maps and settings are not affected."
              onConfirm={() => {
                setNetwork((n) => n.map((r) => ({ ...r, bluetooth: 0, wifi: 0, cellular: 0 })));
                toast.success("Usage statistics reset");
              }}
            />
          </div>
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}

function Channel({
  icon: Icon,
  label,
  note,
  value,
  tone,
}: {
  icon: React.ElementType;
  label: string;
  note: string;
  value: number;
  tone: string;
}) {
  return (
    <div className="rounded-lg border border-border/70 bg-card/60 p-3">
      <Icon className={`h-4 w-4 ${tone}`} />
      <p className="mt-2 text-sm font-semibold">{value.toFixed(1)} MB</p>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="label-mono text-muted-foreground">{note}</p>
    </div>
  );
}

function ConfirmButton({
  label,
  icon: Icon,
  title,
  description,
  onConfirm,
  destructive = false,
  full = false,
}: {
  label: string;
  icon: React.ElementType;
  title: string;
  description: string;
  onConfirm: () => void;
  destructive?: boolean;
  full?: boolean;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant={destructive ? "destructive" : "secondary"}
          className={full ? "w-full" : undefined}
        >
          <Icon className="h-4 w-4" /> {label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}