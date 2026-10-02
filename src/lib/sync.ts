import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { CommunityReport } from "@/lib/reports";

/**
 * Two stores:
 *  - Offline store: a local outbox on this phone (localStorage).
 *  - Online store: the cloud database.
 * Everything is written to the outbox first; when the internet is available
 * the outbox is uploaded and each uploaded item is removed from the phone.
 */

type OutboxTable = "community_reports" | "sos_alerts" | "chat_backups";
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
      const { error } = await supabase.from(item.table).insert(item.row as never);
      // Duplicate id means it was already uploaded — safe to drop locally.
      if (!error || error.code === "23505") {
        writeOutbox(readOutbox().filter((x) => x.id !== item.id));
        sent++;
      } else {
        failed++;
      }
    }
    if (sent) window.dispatchEvent(new Event("raven:reports"));
    return { sent, failed };
  })().finally(() => {
    flushing = null;
  });
  return flushing;
}

/** Reports still waiting on this phone to be uploaded. */
export function pendingReports(): CommunityReport[] {
  return readOutbox()
    .filter((i) => i.table === "community_reports")
    .map((i) => {
      const r = i.row as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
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
