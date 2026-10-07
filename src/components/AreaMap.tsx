/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { LocateFixed, Download, Hospital, Tent, Crosshair, Route as RouteIcon, WifiOff, Trash2, Loader2, MessageSquareWarning, X, PackageOpen, HandHeart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loadGoogleMaps } from "@/lib/google-maps";
import { getNearbyFacilities, getRouteTo, type Facility, type RouteResult } from "@/lib/places.functions";
import { enqueue, fetchCloudReports, fetchSosAlerts, pendingReports, pendingSupplyPledges, pendingSupplyRequests } from "@/lib/sync";
import { fetchSupplyRequests, type SupplyRequest } from "@/lib/supply-requests";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { timeAgo, type CommunityReport } from "@/lib/reports";
import { supabase } from "@/integrations/supabase/client";
import { buildLocalZones, severityFromWeather, zoneHex, type LocalZone } from "@/lib/zones";
import { zoneMeta } from "@/lib/mesh-data";
import { distanceMeters, formatDistance, pixelOffset } from "@/lib/geo";
import { deletePack, loadCachedTile, readPack, savePack, type OfflinePack } from "@/lib/offline-maps";
import { useLocation, FALLBACK_LOCATION } from "@/hooks/use-location";

type Coords = { lat: number; lng: number };

type SosPin = { id: string; name: string; need: string; lat: number; lng: number; at: number };
type Feedback = { id: string; kind: string; lat: number; lng: number; createdAt: number };

const FEEDBACK_KINDS: { label: string; color: string; emoji: string }[] = [
  { label: "Road blocked", color: "#dc2626", emoji: "⛔" },
  { label: "Water rising", color: "#2563eb", emoji: "🌊" },
  { label: "Bridge broken", color: "#b91c1c", emoji: "🌉" },
  { label: "Heavy traffic", color: "#ea580c", emoji: "🚗" },
  { label: "Shortcut", color: "#7c3aed", emoji: "↪" },
  { label: "Road clear", color: "#16a34a", emoji: "✅" },
];

const FB_KEY = "raven.road-feedback";

function loadFeedback(): Feedback[] {
  try {
    return JSON.parse(localStorage.getItem(FB_KEY) ?? "[]") as Feedback[];
  } catch {
    return [];
  }
}

/** Demo SOS alerts placed around the user until real mesh alerts arrive. */
function sosAround(c: Coords): SosPin[] {
  return [
    { id: "s1", name: "Priya S.", need: "Medical", lat: c.lat + 0.0012, lng: c.lng + 0.0009, at: Date.now() - 4 * 60000 },
    { id: "s2", name: "Rahul K.", need: "Trapped", lat: c.lat - 0.0015, lng: c.lng + 0.0018, at: Date.now() - 11 * 60000 },
  ];
}

function placeReport(r: CommunityReport, i: number, c: Coords): Coords {
  if (r.lat != null && r.lng != null) return { lat: r.lat, lng: r.lng };
  const a = (i + 1) * 2.1;
  return { lat: c.lat + Math.sin(a) * 0.002, lng: c.lng + Math.cos(a) * 0.002 };
}

const hospitalAvailability = (open: boolean | null) =>
  open === true
    ? { label: "Treatment available", color: "#16a34a" }
    : open === false
      ? { label: "Currently unavailable", color: "#dc2626" }
      : { label: "Availability unconfirmed", color: "#eab308" };

const hospitalPinSvg = (color: string) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="38" height="46" viewBox="0 0 38 46"><path d="M19 1C9.06 1 1 9.06 1 19c0 13.5 18 26 18 26s18-12.5 18-26C37 9.06 28.94 1 19 1Z" fill="${color}" stroke="white" stroke-width="2"/><path d="M17 10h4v7h7v4h-7v7h-4v-7h-7v-4h7z" fill="white"/></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
};

function ScrollingLabel({ text, className = "" }: { text: string; className?: string }) {
  const viewport = useRef<HTMLSpanElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const measure = () => setOverflows((label.current?.getBoundingClientRect().width ?? 0) > (viewport.current?.clientWidth ?? 0) + 1);
    measure();
    const observer = new ResizeObserver(measure);
    if (viewport.current) observer.observe(viewport.current);
    return () => observer.disconnect();
  }, [text]);

  return (
    <span ref={viewport} title={text} className={`block min-w-0 max-w-full overflow-hidden whitespace-nowrap ${className}`}>
      <span className={overflows ? "map-label-track" : "inline-block max-w-full truncate align-bottom"}>
        <span ref={label} className={overflows ? "inline-block shrink-0 pr-8" : "inline-block"}>{text}</span>
        {overflows && <span aria-hidden="true" className="inline-block shrink-0 pr-8">{text}</span>}
      </span>
    </span>
  );
}

export function AreaMap({ severityHint }: { severityHint?: { windKph: number; rain: number } }) {
  const { coords, denied } = useLocation();
  const me = coords ?? FALLBACK_LOCATION;
  const [online, setOnline] = useState(true);
  const [pack, setPack] = useState<OfflinePack | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [selected, setSelected] = useState<Facility | null>(null);
  const [route, setRoute] = useState<RouteResult | null>(null);
  const [routing, setRouting] = useState(false);
  const dragStartY = useRef<number | null>(null);
  const closeCard = useCallback(() => {
    setSelected(null);
    setRoute(null);
    setRouting(false);
  }, []);
  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [sos, setSos] = useState<SosPin[]>([]);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [picking, setPicking] = useState<string | null>(null);
  const [supplies, setSupplies] = useState<SupplyRequest[]>([]);
  const [supply, setSupply] = useState<SupplyRequest | null>(null);
  const [giveAmount, setGiveAmount] = useState("");
  useEffect(() => {
    let alive = true;
    const load = async () => {
      const cloud = await fetchSupplyRequests();
      const pending = pendingSupplyRequests();
      const pledges = pendingSupplyPledges();
      const all = [...pending, ...cloud.filter((c) => !pending.some((p) => p.id === c.id)).map((c) => ({ ...c, quantityPledged: c.quantityPledged + (pledges.get(c.id) ?? 0) }))];
      if (!alive) return;
      const active = all.filter((r) => r.quantityPledged < r.quantityNeeded);
      setSupplies(active);
      setSupply((cur) => (cur ? all.find((r) => r.id === cur.id) ?? null : null));
    };
    void load();
    window.addEventListener("raven:supplies", load);
    const ch = supabase
      .channel("area-supplies")
      .on("postgres_changes", { event: "*", schema: "public", table: "supply_requests" }, () => void load())
      .on("postgres_changes", { event: "*", schema: "public", table: "supply_pledges" }, () => void load())
      .subscribe();
    return () => {
      alive = false;
      window.removeEventListener("raven:supplies", load);
      void supabase.removeChannel(ch);
    };
  }, []);
  const pledgeSupply = (r: SupplyRequest) => {
    const remaining = r.quantityNeeded - r.quantityPledged;
    const amount = Number(giveAmount);
    if (!Number.isInteger(amount) || amount < 1 || amount > remaining) {
      toast.error(`Enter a quantity from 1 to ${remaining}`);
      return;
    }
    enqueue("supply_pledges", { id: crypto.randomUUID(), request_id: r.id, quantity: amount });
    const updated = { ...r, quantityPledged: r.quantityPledged + amount };
    setSupplies((cur) => cur.map((x) => (x.id === r.id ? updated : x)).filter((x) => x.quantityPledged < x.quantityNeeded));
    setSupply(updated);
    setGiveAmount("");
    window.dispatchEvent(new Event("raven:supplies"));
    toast.success(`You offered ${amount} ${r.itemName}`);
  };
  const pickingRef = useRef<string | null>(null);
  pickingRef.current = picking;

  useEffect(() => {
    const sync = async () => {
      const [cloud, alerts] = await Promise.all([fetchCloudReports(), fetchSosAlerts()]);
      setReports([...pendingReports(), ...cloud]);
      setSos(
        alerts
          .filter((a) => a.lat != null && a.lng != null)
          .map((a) => ({
            id: a.id,
            name: "Mesh user",
            need: a.needs.join(", ") || "Help",
            lat: a.lat!,
            lng: a.lng!,
            at: new Date(a.created_at).getTime(),
          })),
      );
    };
    void sync();
    setFeedback(loadFeedback());
    window.addEventListener("raven:reports", sync);
    const channel = supabase
      .channel("area-incidents")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "sos_alerts" }, () => void sync())
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "community_reports" }, () => void sync())
      .subscribe();
    return () => {
      window.removeEventListener("raven:reports", sync);
      void supabase.removeChannel(channel);
    };
  }, []);

  const addFeedback = useCallback((lat: number, lng: number) => {
    const kind = pickingRef.current;
    if (!kind) return;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      setPicking(null);
      return;
    }
    setFeedback((prev) => {
      const next = [{ id: crypto.randomUUID(), kind, lat, lng, createdAt: Date.now() }, ...prev];
      localStorage.setItem(FB_KEY, JSON.stringify(next));
      return next;
    });
    setPicking(null);
    toast.success(`"${kind}" shared with people nearby`);
  }, []);

  const facilitiesFn = useServerFn(getNearbyFacilities);
  const routeFn = useServerFn(getRouteTo);

  useEffect(() => {
    setPack(readPack());
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  const query = useQuery({
    queryKey: ["facilities", me.lat.toFixed(2), me.lng.toFixed(2)],
    enabled: online,
    staleTime: 10 * 60_000,
    queryFn: () => facilitiesFn({ data: me }),
  });

  const facilities = useMemo<Facility[]>(
    () => (online ? (query.data ?? pack?.facilities ?? []) : (pack?.facilities ?? [])),
    [online, query.data, pack],
  );

  const zones = useMemo<LocalZone[]>(
    () =>
      pack && !online
        ? pack.zones
        : buildLocalZones(me, severityFromWeather(severityHint?.windKph ?? 0, severityHint?.rain ?? 0)),
    [pack, online, me, severityHint],
  );

  const navigateTo = useCallback(
    async (facility: Facility) => {
      setSelected(facility);
      const cached = pack?.routes[facility.id];
      if (!online) {
        setRoute(cached ?? null);
        if (!cached) toast.info("This destination was not saved for offline use. Showing direct bearing only.");
        return;
      }
      setRouting(true);
      try {
        const result = await routeFn({ data: { origin: me, destination: { lat: facility.lat, lng: facility.lng } } });
        setRoute(result);
      } catch {
        setRoute(cached ?? null);
        toast.error("Could not build the route right now.");
      } finally {
        setRouting(false);
      }
    },
    [me, online, pack, routeFn],
  );

  const download = useCallback(async () => {
    setDownloading(true);
    try {
      const list = query.data ?? (await facilitiesFn({ data: me }));
      const priority = [
        ...list.filter((f) => f.kind === "hospital").slice(0, 4),
        ...list.filter((f) => f.kind === "camp").slice(0, 4),
      ];
      const routes: Record<string, RouteResult> = {};
      for (const f of priority) {
        try {
          routes[f.id] = await routeFn({ data: { origin: me, destination: { lat: f.lat, lng: f.lng } } });
        } catch {
          /* skip unreachable destination */
        }
      }
      const saved = await savePack({
        name: "My area",
        center: me,
        downloadedAt: new Date().toISOString(),
        facilities: list,
        zones,
        routes,
      });
      setPack(saved);
      toast.success(`Offline map saved · ${saved.sizeKb} KB`);
    } catch {
      toast.error("Download failed. Try again with a stable connection.");
    } finally {
      setDownloading(false);
    }
  }, [facilitiesFn, me, query.data, routeFn, zones]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="label-mono text-muted-foreground">
            {online ? "live google map" : "offline saved map"} · {denied ? "location off" : "gps active"}
          </p>
          <p className="text-xs text-muted-foreground">
            {pack ? `Saved ${new Date(pack.downloadedAt).toLocaleDateString()} · ${pack.sizeKb} KB` : "No offline map saved yet"}
          </p>
        </div>
        <div className="flex gap-2">
          {pack && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                deletePack();
                setPack(null);
                toast.success("Offline map deleted");
              }}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
          <Button size="sm" onClick={() => void download()} disabled={downloading || !online}>
            {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {pack ? "Update offline" : "Save offline"}
          </Button>
        </div>
      </div>

      <div className="panel relative aspect-square overflow-hidden">
        {online ? (
          <LiveMap
            me={me}
            facilities={facilities}
            zones={zones}
            route={route}
            onSelect={(f) => void navigateTo(f)}
            reports={reports}
            sos={sos}
            feedback={feedback}
            supplies={supplies}
            onSupply={(r) => { setSupply(r); setGiveAmount(""); }}
            picking={picking}
            onPickSpot={addFeedback}
          />
        ) : (
          <OfflineMap me={me} pack={pack} facilities={facilities} zones={zones} route={route} />
        )}

        {!online && (
          <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded bg-warning px-2 py-1 text-[10px] font-bold uppercase text-background">
            <WifiOff className="h-3 w-3" /> Offline map
          </span>
        )}

        {selected && (
          <div
            className="absolute inset-x-3 bottom-3 rounded-lg border border-border bg-background/95 p-3 pt-2 backdrop-blur"
            onTouchStart={(e) => {
              dragStartY.current = e.touches[0]?.clientY ?? null;
            }}
            onTouchMove={(e) => {
              const start = dragStartY.current;
              if (start != null && (e.touches[0]?.clientY ?? 0) - start > 60) {
                dragStartY.current = null;
                closeCard();
              }
            }}
            onTouchEnd={() => {
              dragStartY.current = null;
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="mx-1 h-1 w-10 shrink-0 self-center rounded-full bg-muted-foreground/40" aria-hidden="true" />
              <button
                type="button"
                aria-label="Close navigation"
                onClick={closeCard}
                className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-border bg-card text-muted-foreground transition hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="label-mono -mt-2 text-muted-foreground">{selected.kind === "hospital" ? "hospital" : "refuge camp"}</p>
            <div className="mt-0.5 flex items-start justify-between gap-3">
              <div>
                <p className="font-display font-bold">{selected.name}</p>
                <p className="text-xs text-muted-foreground">{selected.address}</p>
                {selected.kind === "hospital" && (
                  <p className="mt-1 flex items-center gap-1.5 text-xs font-medium">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: hospitalAvailability(selected.open).color }}
                    />
                    {hospitalAvailability(selected.open).label}
                  </p>
                )}
                <p className="mt-1 text-xs">
                  {routing
                    ? "Building route…"
                    : route
                      ? `${formatDistance(route.distanceMeters)} · about ${route.durationMinutes} min by road`
                      : `${formatDistance(distanceMeters(me, selected))} direct`}
                </p>
              </div>
              <Button size="sm" onClick={() => void navigateTo(selected)}>
                <RouteIcon className="h-4 w-4" /> Navigate
              </Button>
            </div>
            {route?.steps.length ? (
              <ol className="invisible-scrollbar mt-2 max-h-24 list-decimal overflow-y-auto pl-4 text-[11px] text-muted-foreground">
                {route.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            ) : null}
          </div>
        )}
        {supply && (() => {
          const supplied = Math.min(supply.quantityPledged, supply.quantityNeeded);
          const remaining = supply.quantityNeeded - supplied;
          return (
            <div className="absolute inset-x-3 bottom-3 rounded-lg border border-border bg-background/95 p-3 backdrop-blur">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="label-mono text-muted-foreground">supply request · {supply.pending ? "waiting to sync" : timeAgo(supply.createdAt)}</p>
                  <p className="font-display font-bold">{supply.itemName}</p>
                  <p className="truncate text-xs text-muted-foreground">{supply.place}</p>
                </div>
                <button type="button" aria-label="Close supply request" onClick={() => setSupply(null)} className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-border bg-card text-muted-foreground hover:text-foreground">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              {supply.mediaUrl && supply.mediaType === "image" && <img src={supply.mediaUrl} alt={`Request for ${supply.itemName}`} className="mt-2 h-24 w-full rounded-md object-cover" />}
              {supply.mediaUrl && supply.mediaType === "video" && <video src={supply.mediaUrl} controls preload="metadata" className="mt-2 h-24 w-full rounded-md object-cover" />}
              {supply.description && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{supply.description}</p>}
              <div className="mt-2 flex items-baseline justify-between text-xs"><strong className="tabular-nums">{supplied} of {supply.quantityNeeded} supplied</strong><span className="font-medium text-primary">{remaining} left</span></div>
              <Progress value={(supplied / supply.quantityNeeded) * 100} className="mt-1.5 h-2" />
              {remaining > 0 && !supply.pending ? (
                <div className="mt-2 flex gap-2">
                  <Input className="min-w-0" type="number" min="1" max={remaining} inputMode="numeric" value={giveAmount} onChange={(e) => setGiveAmount(e.target.value)} placeholder={`I can give (max ${remaining})`} />
                  <Button onClick={() => pledgeSupply(supply)}><HandHeart className="h-4 w-4" /> Give</Button>
                </div>
              ) : (
                <p className="mt-2 text-xs text-muted-foreground">{remaining === 0 ? "Fully supplied — thank you!" : "Pledging opens once this request syncs."}</p>
              )}
            </div>
          );
        })()}
      </div>

      <section className="panel p-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold"><PackageOpen className="h-4 w-4 text-primary" /> Supplies needed nearby</h2>
        <ul className="mt-3 space-y-2">
          {supplies.map((r) => {
            const remaining = r.quantityNeeded - r.quantityPledged;
            return (
              <li key={r.id}>
                <button type="button" onClick={() => { setSelected(null); setSupply(r); setGiveAmount(""); }} className="flex w-full min-w-0 items-center gap-3 rounded-md border border-border p-2.5 text-left hover:border-primary/40">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-primary/15 text-primary"><PackageOpen className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1">
                    <ScrollingLabel text={r.itemName} className="text-sm font-medium" />
                    <ScrollingLabel text={`${r.place}${r.lat == null ? " · no map location" : ""}`} className="text-xs text-muted-foreground" />
                  </span>
                  <span className="shrink-0 text-right text-xs"><strong className="block tabular-nums text-primary">{remaining} left</strong><span className="text-muted-foreground">of {r.quantityNeeded}</span></span>
                </button>
              </li>
            );
          })}
          {supplies.length === 0 && <li className="text-xs text-muted-foreground">No open supply requests right now.</li>}
        </ul>
      </section>

      <section className="panel p-4">
        <p className="label-mono flex items-center gap-1.5 text-muted-foreground">
          <MessageSquareWarning className="h-3.5 w-3.5" /> share road conditions
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {FEEDBACK_KINDS.map((k) => (
            <Button
              key={k.label}
              size="sm"
              variant={picking === k.label ? "default" : "outline"}
              onClick={() => setPicking(picking === k.label ? null : k.label)}
            >
              <span aria-hidden>{k.emoji}</span> {k.label}
            </Button>
          ))}
        </div>
        {feedback.length > 0 && (
          <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
            {feedback.slice(0, 4).map((f) => (
              <li key={f.id}>{f.kind} · {timeAgo(f.createdAt)}</li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel p-4">
        <h2 className="text-sm font-semibold">Danger zones around you</h2>
        <ul className="mt-3 space-y-2">
          {zones.map((z) => (
            <li key={z.id} className={`flex items-center gap-3 rounded-md p-2.5 ring-1 ${zoneMeta[z.level].bg} ${zoneMeta[z.level].ring}`}>
              <span className="h-8 w-1.5 rounded-full" style={{ backgroundColor: zoneHex[z.level] }} />
              <div className="flex-1">
                <p className="text-sm font-medium">{z.name}</p>
                <p className="text-xs text-muted-foreground">{z.note}</p>
              </div>
              <span className={`label-mono ${zoneMeta[z.level].text}`}>{zoneMeta[z.level].label}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
        {facilities.slice(0, 10).map((f) => (
          <Button
            key={f.id}
            type="button"
            variant="ghost"
            onClick={() => void navigateTo(f)}
            className="panel flex h-auto min-h-20 w-full min-w-0 max-w-full items-center justify-start gap-3 overflow-hidden p-3.5 text-left transition-colors hover:border-primary/40"
          >
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${f.kind === "hospital" ? "bg-danger/15 text-danger" : "bg-safe/15 text-safe"}`}
            >
              {f.kind === "hospital" ? <Hospital className="h-4 w-4" /> : <Tent className="h-4 w-4" />}
            </span>
            <span className="block min-w-0 flex-1 overflow-hidden">
              <ScrollingLabel text={f.name} className="text-sm font-medium" />
              <ScrollingLabel text={`${formatDistance(distanceMeters(me, f))} · ${f.address || "Tap to navigate"}`} className="text-xs text-muted-foreground" />
              {f.kind === "hospital" && (
                <span className="mt-0.5 block text-[11px] font-medium" style={{ color: hospitalAvailability(f.open).color }}>
                  {hospitalAvailability(f.open).label}
                </span>
              )}
            </span>
            <Crosshair className="h-4 w-4 shrink-0 text-muted-foreground" />
          </Button>
        ))}
        {facilities.length === 0 && (
          <p className="text-xs text-muted-foreground">
            {online ? "Looking for hospitals and shelters near you…" : "Save an offline map while online to keep these available."}
          </p>
        )}
      </section>
    </div>
  );
}

function LiveMap({
  me,
  facilities,
  zones,
  route,
  onSelect,
  reports,
  sos,
  feedback,
  supplies,
  onSupply,
  picking,
  onPickSpot,
}: {
  me: Coords;
  facilities: Facility[];
  zones: LocalZone[];
  route: RouteResult | null;
  onSelect: (f: Facility) => void;
  reports: CommunityReport[];
  sos: SosPin[];
  feedback: Feedback[];
  supplies: SupplyRequest[];
  onSupply: (r: SupplyRequest) => void;
  picking: string | null;
  onPickSpot: (lat: number, lng: number) => void;
}) {
  const node = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const overlays = useRef<any[]>([]);
  const [failed, setFailed] = useState(false);
  const pickRef = useRef(onPickSpot);
  pickRef.current = onPickSpot;

  useEffect(() => {
    let alive = true;
    void loadGoogleMaps()
      .then((maps: any) => {
        if (!alive || !node.current) return;
        mapRef.current ??= new maps.Map(node.current, {
          center: me,
          zoom: 14,
          disableDefaultUI: true,
          zoomControl: true,
          clickableIcons: false,
          gestureHandling: "greedy",
          styles: [{ featureType: "poi", stylers: [{ visibility: "off" }] }],
        });
        const map = mapRef.current;
        if (!map.__ravenPickListener) {
          map.__ravenPickListener = true;
          map.addListener("click", (e: any) => pickRef.current(e.latLng.lat(), e.latLng.lng()));
        }
        const info = new maps.InfoWindow();
        const pin = (pos: any, color: string, label: string, html: string, scale = 9) => {
          const m = new maps.Marker({
            map,
            position: pos,
            label: label ? { text: label, fontSize: "12px" } : undefined,
            icon: { path: maps.SymbolPath.CIRCLE, scale, fillColor: color, fillOpacity: 1, strokeColor: "#fff", strokeWeight: 2 },
          });
          m.addListener("click", () => {
            info.setContent(`<div style="font:13px system-ui;color:#111;max-width:220px">${html}</div>`);
            info.open({ map, anchor: m });
          });
          overlays.current.push(m);
        };

        overlays.current.forEach((o) => o?.setMap?.(null));
        overlays.current = [];

        overlays.current.push(
          new maps.Marker({
            map,
            position: me,
            title: "You are here",
            icon: { path: maps.SymbolPath.CIRCLE, scale: 8, fillColor: "#2563eb", fillOpacity: 1, strokeColor: "#fff", strokeWeight: 3 },
          }),
        );

        zones.forEach((z) => {
          overlays.current.push(
            new maps.Circle({
              map,
              center: { lat: z.lat, lng: z.lng },
              radius: z.radius,
              fillColor: zoneHex[z.level],
              fillOpacity: 0.16,
              strokeColor: zoneHex[z.level],
              strokeOpacity: 0.7,
              strokeWeight: 1,
            }),
          );
        });

        facilities.forEach((f) => {
          const availability = hospitalAvailability(f.open);
          const marker = new maps.Marker({
            map,
            position: { lat: f.lat, lng: f.lng },
            title: f.kind === "hospital" ? `${f.name} — ${availability.label}` : f.name,
            icon:
              f.kind === "hospital"
                ? {
                    url: hospitalPinSvg(availability.color),
                    scaledSize: new maps.Size(38, 46),
                    anchor: new maps.Point(19, 45),
                  }
                : {
                    path: maps.SymbolPath.CIRCLE,
                    scale: 7,
                    fillColor: "#16a34a",
                    fillOpacity: 1,
                    strokeColor: "#fff",
                    strokeWeight: 2,
                  },
          });
          marker.addListener("click", () => onSelect(f));
          overlays.current.push(marker);
        });

        [...sos, ...sosAround(me)].forEach((s) => {
          overlays.current.push(
            new maps.Circle({ map, center: s, radius: 60, fillColor: "#dc2626", fillOpacity: 0.15, strokeColor: "#dc2626", strokeWeight: 1 }),
          );
          pin(s, "#dc2626", "!", `<b>SOS · ${s.need}</b><br/>${s.name} · ${timeAgo(s.at)}`, 11);
        });
        reports.forEach((r, i) =>
          pin(
            placeReport(r, i, me),
            "#eab308",
            "R",
            `<b>${r.category}</b><br/>${r.description}<br/><i>${r.place} · ${timeAgo(r.createdAt)} · ${r.helpers} helping</i>`,
          ),
        );
        feedback.forEach((f) => {
          const k = FEEDBACK_KINDS.find((x) => x.label === f.kind);
          pin(f, k?.color ?? "#64748b", k?.emoji ?? "•", `<b>${f.kind}</b><br/>${timeAgo(f.createdAt)}`, 12);
        });

        supplies.forEach((r) => {
          if (r.lat == null || r.lng == null) return;
          const left = r.quantityNeeded - r.quantityPledged;
          const m = new maps.Marker({
            map,
            position: { lat: r.lat, lng: r.lng },
            title: `${r.itemName} — ${left} of ${r.quantityNeeded} still needed`,
            label: { text: "📦", fontSize: "13px" },
            icon: { path: maps.SymbolPath.CIRCLE, scale: 12, fillColor: "#7c3aed", fillOpacity: 1, strokeColor: "#fff", strokeWeight: 2 },
          });
          m.addListener("click", () => onSupply(r));
          overlays.current.push(m);
        });

        if (route?.polyline.length) {
          overlays.current.push(
            new maps.Polyline({ map, path: route.polyline, strokeColor: "#2563eb", strokeWeight: 5, strokeOpacity: 0.85 }),
          );
          const bounds = new maps.LatLngBounds();
          route.polyline.forEach((p) => bounds.extend(p));
          map.fitBounds(bounds, 48);
        }
      })
      .catch(() => setFailed(true));
    return () => {
      alive = false;
    };
  }, [me, facilities, zones, route, onSelect, reports, sos, feedback, supplies, onSupply]);

  return (
    <>
      <div ref={node} className="absolute inset-0" aria-label="Live area map with hospitals, camps, danger zones, SOS alerts and reports" />
      <LocateButton onClick={() => locateMe(mapRef.current, me)} />
      {picking && (
        <div className="absolute inset-x-3 top-3 z-10 flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm shadow-lg">
          <span>Tap the map where: <b>{picking}</b></span>
          <button aria-label="Cancel" onClick={() => pickRef.current(NaN, NaN)}><X className="h-4 w-4" /></button>
        </div>
      )}
      {failed && (
        <div className="absolute inset-0 grid place-items-center p-8 text-center">
          <p className="text-sm text-muted-foreground">Map could not load. Save an offline map when the connection returns.</p>
        </div>
      )}
    </>
  );
}

export function locateMe(map: any, fallback: { lat: number; lng: number }) {
  if (!map) return;
  const go = (p: { lat: number; lng: number }) => {
    map.panTo(p);
    map.setZoom(16);
  };
  if (typeof navigator !== "undefined" && navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => go({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => go(fallback),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 10_000 },
    );
  } else go(fallback);
}

export function LocateButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Go to my current location"
      title="My location"
      className="absolute bottom-3 left-3 z-10 grid h-11 w-11 place-items-center rounded-full border border-border bg-card text-primary shadow-lg transition hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <LocateFixed className="h-5 w-5" />
    </button>
  );
}

function OfflineMap({
  me,
  pack,
  facilities,
  zones,
  route,
}: {
  me: Coords;
  pack: OfflinePack | null;
  facilities: Facility[];
  zones: LocalZone[];
  route: RouteResult | null;
}) {
  const [src, setSrc] = useState<string | null>(null);
  const zoom = 14;
  const center = pack?.center ?? me;

  useEffect(() => {
    let url: string | null = null;
    void loadCachedTile(center, zoom).then((value) => {
      url = value;
      setSrc(value);
    });
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [center]);

  if (!pack || !src) {
    return (
      <div className="absolute inset-0 grid place-items-center p-8 text-center">
        <p className="text-sm text-muted-foreground">
          You are offline and no map is saved for this area. Save one while connected to navigate without internet.
        </p>
      </div>
    );
  }

  const place = (p: Coords) => {
    const { x, y } = pixelOffset(center, p, zoom);
    return { left: `calc(50% + ${x}px)`, top: `calc(50% + ${y}px)` };
  };

  return (
    <>
      <img src={src} alt="Saved offline map of your area" className="absolute inset-0 h-full w-full object-cover" />
      <svg viewBox="-320 -320 640 640" className="absolute inset-0 h-full w-full">
        {zones.map((z) => {
          const { x, y } = pixelOffset(center, { lat: z.lat, lng: z.lng }, zoom);
          const metersPerPx = (156543.03392 * Math.cos((center.lat * Math.PI) / 180)) / 2 ** zoom;
          return (
            <circle key={z.id} cx={x} cy={y} r={z.radius / metersPerPx} fill={zoneHex[z.level]} fillOpacity="0.18" stroke={zoneHex[z.level]} strokeWidth="1" />
          );
        })}
        {route?.polyline.length ? (
          <polyline
            points={route.polyline.map((p) => {
              const { x, y } = pixelOffset(center, p, zoom);
              return `${x},${y}`;
            }).join(" ")}
            fill="none"
            stroke="#2563eb"
            strokeWidth="4"
          />
        ) : null}
      </svg>
      {facilities.map((f) => (
        f.kind === "hospital" ? (
          <span
            key={f.id}
            style={{ ...place(f), backgroundColor: hospitalAvailability(f.open).color }}
            className="absolute flex h-8 w-8 -translate-x-1/2 -translate-y-full rotate-45 items-center justify-center rounded-[50%_50%_50%_0] border-2 border-background shadow-sm"
            title={`${f.name} — ${hospitalAvailability(f.open).label}`}
          >
            <span className="relative h-4 w-4 -rotate-45" aria-hidden="true">
              <span className="absolute left-1/2 top-0 h-full w-1 -translate-x-1/2 rounded-sm bg-background" />
              <span className="absolute left-0 top-1/2 h-1 w-full -translate-y-1/2 rounded-sm bg-background" />
            </span>
          </span>
        ) : (
          <span
            key={f.id}
            style={place(f)}
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-safe p-1 ring-2 ring-background"
            title={f.name}
          >
            <Tent className="h-3 w-3 text-background" />
          </span>
        )
      ))}
      <span style={place(me)} className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary ring-2 ring-white" />
    </>
  );
}
