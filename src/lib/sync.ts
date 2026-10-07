import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { CommunityReport } from "@/lib/reports";
import type { SupplyRequest } from "@/lib/supply-requests";
import { deletePendingMedia, takePendingMedia } from "@/lib/supply-requests";

/**
 * Two stores:
 *  - Offline store: a local outbox on this phone (localStorage).
 *  - Online store: the cloud database.
 * Everything is written to the outbox first; when the internet is available
 * the outbox is uploaded and each uploaded item is removed from the phone.
 */

type OutboxTable = "community_reports" | "sos_alerts" | "chat_backups" | "supply_requests" | "supply_pledges";
type OutboxItem = { id: string; table: OutboxTable; row: Record<string, unknown>; queuedAt: number };

const OUTBOX_KEY = "raven.outbox";
const DEVICE_KEY = "raven.device-id";
const EVENT = "raven:outbox";

export function deviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

export function readOutbox(): OutboxItem[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(OUTBOX_KEY) ?? "[]") as OutboxItem[];
  } catch {
    return [];
  }
}

function writeOutbox(items: OutboxItem[]) {
  localStorage.setItem(OUTBOX_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(EVENT));
}

export function enqueue(table: OutboxTable, row: Record<string, unknown>) {
  const id = (row["id"] as string) ?? crypto.randomUUID();
  writeOutbox([...readOutbox(), { id, table, row: { ...row, id, device_id: deviceId() }, queuedAt: Date.now() }]);
  if (navigator.onLine) void flushOutbox();
}

let flushing: Promise<{ sent: number; failed: number }> | null = null;

export function flushOutbox() {
  flushing ??= (async () => {
    let sent = 0;
    let failed = 0;
    for (const item of readOutbox()) {
      const row = { ...item.row };
      const mediaId = typeof row["media_pending_id"] === "string" ? row["media_pending_id"] : null;
      if (item.table === "supply_requests" && mediaId) {
        const blob = await takePendingMedia(mediaId).catch(() => null);
        if (blob) {
          const originalName = typeof row["media_name"] === "string" ? row["media_name"] : "attachment";
          const extension = originalName.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "") || (blob.type.startsWith("video/") ? "webm" : "jpg");
          const path = `requests/${item.id}.${extension}`;
          const upload = await supabase.storage.from("emergency-media").upload(path, blob, { contentType: blob.type, upsert: false });
          if (upload.error) {
            failed++;
            continue;
          }
          row["media_path"] = path;
        }
      }
      delete row["media_pending_id"];
      delete row["media_name"];
      const { error } = await supabase.from(item.table).insert(row as never);
      // Duplicate id means it was already uploaded — safe to drop locally.
      if (!error || error.code === "23505") {
        writeOutbox(readOutbox().filter((x) => x.id !== item.id));
        if (mediaId) await deletePendingMedia(mediaId).catch(() => undefined);
        sent++;
      } else {
        failed++;
      }
    }
    if (sent) {
      window.dispatchEvent(new Event("raven:reports"));
      window.dispatchEvent(new Event("raven:supplies"));
    }
    return { sent, failed };
  })().finally(() => {
    flushing = null;
  });
  return flushing;
}

export function pendingSupplyRequests(): SupplyRequest[] {
  return readOutbox().filter((entry) => entry.table === "supply_requests").map((entry) => ({
    id: entry.id,
    itemName: String(entry.row["item_name"] ?? ""),
    quantityNeeded: Number(entry.row["quantity_needed"] ?? 0),
    quantityPledged: 0,
    description: String(entry.row["description"] ?? ""),
    place: String(entry.row["place"] ?? ""),
    mediaUrl: null,
    mediaType: entry.row["media_type"] === "video" ? "video" : entry.row["media_type"] === "image" ? "image" : null,
    createdAt: new Date(String(entry.row["created_at"])).getTime(),
    lat: entry.row["lat"] == null ? null : Number(entry.row["lat"]),
    lng: entry.row["lng"] == null ? null : Number(entry.row["lng"]),
    pending: true,
  }));
}

export function pendingSupplyPledges(): Map<string, number> {
  const totals = new Map<string, number>();
  for (const entry of readOutbox().filter((item) => item.table === "supply_pledges")) {
    const requestId = String(entry.row["request_id"] ?? "");
    totals.set(requestId, (totals.get(requestId) ?? 0) + Number(entry.row["quantity"] ?? 0));
  }
  return totals;
}

/** Reports still waiting on this phone to be uploaded. */
export function pendingReports(): CommunityReport[] {
  return readOutbox()
    .filter((i) => i.table === "community_reports")
    .map((i) => {
      const r = i.row as any; // eslint-disable-line @typescript-eslint/no-explicit-any
      return {
        id: r.id,
        category: r.category,
        description: r.description,
        place: r.place,
        photo: r.photo,
        lat: r.lat ?? undefined,
        lng: r.lng ?? undefined,
        helpers: 0,
        createdAt: new Date(r.created_at).getTime(),
        pending: true,
      };
    });
}

export async function fetchCloudReports(): Promise<CommunityReport[]> {
  const { data, error } = await supabase
    .from("community_reports")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error || !data) return [];
  return data.map((r) => ({
    id: r.id,
    category: r.category as CommunityReport["category"],
    description: r.description,
    place: r.place,
    photo: r.photo,
    lat: r.lat ?? undefined,
    lng: r.lng ?? undefined,
    helpers: r.helpers,
    createdAt: new Date(r.created_at).getTime(),
  }));
}

export async function fetchSosAlerts() {
  const since = new Date(Date.now() - 24 * 3600_000).toISOString();
  const { data } = await supabase
    .from("sos_alerts")
    .select("*")
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(100);
  return data ?? [];
}

/** Uploads automatically when the connection returns. Mount once. */
export function useAutoSync() {
  useEffect(() => {
    const go = () => void flushOutbox();
    if (navigator.onLine) go();
    window.addEventListener("online", go);
    return () => window.removeEventListener("online", go);
  }, []);
}

export function useSyncStatus() {
  const [pending, setPending] = useState(0);
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const update = () => {
      setPending(readOutbox().length);
      setOnline(navigator.onLine);
    };
    update();
    window.addEventListener(EVENT, update);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener(EVENT, update);
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return { pending, online };
}
