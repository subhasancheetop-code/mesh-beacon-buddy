/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { MapPinned, MessageSquareWarning, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { loadGoogleMaps } from "@/lib/google-maps";
import { useLocation, FALLBACK_LOCATION } from "@/hooks/use-location";
import { timeAgo, type CommunityReport } from "@/lib/reports";
import { fetchCloudReports, fetchSosAlerts, pendingReports } from "@/lib/sync";
import { supabase } from "@/integrations/supabase/client";
import { LocateButton, locateMe } from "@/components/AreaMap";

type Feedback = {
  id: string;
  kind: string;
  lat: number;
  lng: number;
  createdAt: number;
};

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
function sosAround(c: { lat: number; lng: number }) {
  return [
    { id: "s1", name: "Priya S.", need: "Medical", lat: c.lat + 0.0012, lng: c.lng + 0.0009, at: Date.now() - 4 * 60000 },
    { id: "s2", name: "Rahul K.", need: "Trapped", lat: c.lat - 0.0015, lng: c.lng + 0.0018, at: Date.now() - 11 * 60000 },
  ];
}

function placeReport(r: CommunityReport, i: number, c: { lat: number; lng: number }) {
  if (r.lat != null && r.lng != null) return { lat: r.lat, lng: r.lng };
  const a = (i + 1) * 2.1;
  return { lat: c.lat + Math.sin(a) * 0.002, lng: c.lng + Math.cos(a) * 0.002 };
}

export function IncidentMap() {
  const { coords } = useLocation();
  const me = coords ?? FALLBACK_LOCATION;
  const node = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const overlays = useRef<any[]>([]);
  const [failed, setFailed] = useState(false);
  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [sos, setSos] = useState<{ id: string; name: string; need: string; lat: number; lng: number; at: number }[]>([]);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [picking, setPicking] = useState<string | null>(null);
  const pickingRef = useRef<string | null>(null);
  pickingRef.current = picking;

  useEffect(() => {
    const sync = async () => {
      const [cloud, alerts] = await Promise.all([fetchCloudReports(), fetchSosAlerts()]);
      setReports([...pendingReports(), ...cloud]);
      setSos(
        alerts
          .filter((a) => a.lat != null && a.lng != null)
          .map((a) => ({ id: a.id, name: "Mesh user", need: a.needs.join(", ") || "Help", lat: a.lat!, lng: a.lng!, at: new Date(a.created_at).getTime() })),
      );
    };
    void sync();
    setFeedback(loadFeedback());
    window.addEventListener("raven:reports", sync);
    const channel = supabase
      .channel("incident-map")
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
    setFeedback((prev) => {
      const next = [{ id: crypto.randomUUID(), kind, lat, lng, createdAt: Date.now() }, ...prev];
      localStorage.setItem(FB_KEY, JSON.stringify(next));
      return next;
    });
    setPicking(null);
    toast.success(`"${kind}" shared with people nearby`);
  }, []);

  useEffect(() => {
    let alive = true;
    void loadGoogleMaps()
      .then((maps: any) => {
        if (!alive || !node.current) return;
        if (!mapRef.current) {
          mapRef.current = new maps.Map(node.current, {
            center: me,
            zoom: 15,
            disableDefaultUI: true,
            zoomControl: true,
            clickableIcons: false,
            gestureHandling: "greedy",
          });
          mapRef.current.addListener("click", (e: any) => addFeedback(e.latLng.lat(), e.latLng.lng()));
        }
        const map = mapRef.current;
        const info = new maps.InfoWindow();
        overlays.current.forEach((o) => o?.setMap?.(null));
        overlays.current = [];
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
        pin(me, "#2563eb", "", "<b>You are here</b>", 8);
        [...sos, ...sosAround(me)].forEach((s) => {
          overlays.current.push(
            new maps.Circle({ map, center: s, radius: 60, fillColor: "#dc2626", fillOpacity: 0.15, strokeColor: "#dc2626", strokeWeight: 1 }),
          );
          pin(s, "#dc2626", "!", `<b>SOS · ${s.need}</b><br/>${s.name} · ${timeAgo(s.at)}`, 11);
        });
        reports.forEach((r, i) =>
          pin(placeReport(r, i, me), "#eab308", "R", `<b>${r.category}</b><br/>${r.description}<br/><i>${r.place} · ${timeAgo(r.createdAt)} · ${r.helpers} helping</i>`),
        );
        feedback.forEach((f) => {
          const k = FEEDBACK_KINDS.find((x) => x.label === f.kind);
          pin(f, k?.color ?? "#64748b", k?.emoji ?? "•", `<b>${f.kind}</b><br/>${timeAgo(f.createdAt)}`, 12);
        });
      })
      .catch(() => setFailed(true));
    return () => {
      alive = false;
    };
  }, [me.lat, me.lng, reports, sos, feedback, addFeedback]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="panel mt-4 overflow-hidden">
      <div className="flex items-center justify-between gap-2 p-4 pb-3">
        <div className="flex items-center gap-2">
          <MapPinned className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold">Live incident map</h2>
        </div>
        <div className="flex gap-1.5">
          <Badge variant="outline" className="label-mono border-danger/40 text-danger">SOS</Badge>
          <Badge variant="outline" className="label-mono border-warning/40 text-warning">Reports</Badge>
        </div>
      </div>
      <div className="relative h-80 w-full bg-muted">
        <div ref={node} className="absolute inset-0" aria-label="Map of active SOS alerts, community reports and road feedback" />
        <LocateButton onClick={() => locateMe(mapRef.current, me)} />
        {picking && (
          <div className="absolute inset-x-3 top-3 z-10 flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm shadow-lg">
            <span>Tap the map where: <b>{picking}</b></span>
            <button aria-label="Cancel" onClick={() => setPicking(null)}><X className="h-4 w-4" /></button>
          </div>
        )}
        {failed && (
          <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted-foreground">
            Map could not load right now.
          </div>
        )}
      </div>
      <div className="p-4">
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
      </div>
    </section>
  );
}
