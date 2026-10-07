import { supabase } from "@/integrations/supabase/client";

export type SupplyRequest = { id: string; itemName: string; quantityNeeded: number; quantityPledged: number; description: string; place: string; mediaUrl: string | null; mediaType: "image" | "video" | null; createdAt: number; lat?: number | null; lng?: number | null; pending?: boolean };
const DB_NAME = "raven-offline-media";
const STORE = "files";

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function savePendingMedia(id: string, file: File) {
  const db = await openMediaDb();
  await new Promise<void>((resolve, reject) => {
    const request = db.transaction(STORE, "readwrite").objectStore(STORE).put(file, id);
    request.onsuccess = () => resolve(); request.onerror = () => reject(request.error);
  });
  db.close();
}
export async function takePendingMedia(id: string): Promise<Blob | null> {
  const db = await openMediaDb();
  const value = await new Promise<Blob | null>((resolve, reject) => {
    const request = db.transaction(STORE, "readonly").objectStore(STORE).get(id);
    request.onsuccess = () => resolve((request.result as Blob | undefined) ?? null); request.onerror = () => reject(request.error);
  });
  db.close(); return value;
}
export async function deletePendingMedia(id: string) {
  const db = await openMediaDb();
  await new Promise<void>((resolve, reject) => {
    const request = db.transaction(STORE, "readwrite").objectStore(STORE).delete(id);
    request.onsuccess = () => resolve(); request.onerror = () => reject(request.error);
  });
  db.close();
}

export async function fetchSupplyRequests(): Promise<SupplyRequest[]> {
  const [{ data: requests }, { data: pledges }] = await Promise.all([
    supabase.from("supply_requests").select("*").order("created_at", { ascending: false }).limit(100),
    supabase.from("supply_pledges").select("request_id,quantity").limit(1000),
  ]);
  if (!requests) return [];
  const totals = new Map<string, number>();
  for (const pledge of pledges ?? []) totals.set(pledge.request_id, (totals.get(pledge.request_id) ?? 0) + pledge.quantity);
  const paths = requests.flatMap((request) => request.media_path ? [request.media_path] : []);
  const signed = paths.length ? await supabase.storage.from("emergency-media").createSignedUrls(paths, 3600) : { data: [] as { path: string; signedUrl: string }[] };
  const mediaUrls = new Map((signed.data ?? []).map((entry) => [entry.path, entry.signedUrl]));
  return requests.map((request) => ({ id: request.id, itemName: request.item_name, quantityNeeded: request.quantity_needed, quantityPledged: totals.get(request.id) ?? 0, description: request.description, place: request.place, mediaUrl: request.media_path ? mediaUrls.get(request.media_path) ?? null : null, mediaType: request.media_type === "image" || request.media_type === "video" ? request.media_type : null, createdAt: new Date(request.created_at).getTime(), lat: request.lat, lng: request.lng }));
}