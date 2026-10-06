import { useEffect, useRef, useState } from "react";
import { HandHeart, MapPin, PackagePlus, Paperclip, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { enqueue, pendingSupplyPledges, pendingSupplyRequests } from "@/lib/sync";
import { fetchSupplyRequests, savePendingMedia, type SupplyRequest } from "@/lib/supply-requests";
import { timeAgo } from "@/lib/reports";

export function SupplyRequests({ place }: { place: string }) {
  const [requests, setRequests] = useState<SupplyRequest[]>([]);
  const [open, setOpen] = useState(false);
  const [item, setItem] = useState(""); const [quantity, setQuantity] = useState("");
  const [description, setDescription] = useState(""); const [where, setWhere] = useState("");
  const [media, setMedia] = useState<File | null>(null); const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [giving, setGiving] = useState<Record<string, string>>({});
  const fileRef = useRef<HTMLInputElement>(null); const coordsRef = useRef<{ lat?: number; lng?: number }>({});

  useEffect(() => { navigator.geolocation?.getCurrentPosition((p) => (coordsRef.current = { lat: p.coords.latitude, lng: p.coords.longitude }), () => undefined); }, []);
  useEffect(() => {
    let alive = true;
    const refresh = async () => { const cloud = await fetchSupplyRequests(); const pending = pendingSupplyRequests(); const pendingPledges = pendingSupplyPledges(); if (alive) setRequests([...pending, ...cloud.filter((entry) => !pending.some((p) => p.id === entry.id)).map((entry) => ({ ...entry, quantityPledged: entry.quantityPledged + (pendingPledges.get(entry.id) ?? 0) }))]); };
    void refresh(); window.addEventListener("raven:supplies", refresh);
    const channel = supabase.channel("supply-requests-live").on("postgres_changes", { event: "*", schema: "public", table: "supply_requests" }, refresh).on("postgres_changes", { event: "*", schema: "public", table: "supply_pledges" }, refresh).subscribe();
    return () => { alive = false; window.removeEventListener("raven:supplies", refresh); void supabase.removeChannel(channel); };
  }, []);

  const clearMedia = () => { if (mediaUrl) URL.revokeObjectURL(mediaUrl); setMedia(null); setMediaUrl(null); if (fileRef.current) fileRef.current.value = ""; };
  const pickMedia = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) { toast.error("Choose a photo or video"); return; }
    if (file.size > 15_000_000) { toast.error("File is too large", { description: "Choose a photo or video under 15 MB." }); return; }
    if (mediaUrl) URL.revokeObjectURL(mediaUrl); setMedia(file); setMediaUrl(URL.createObjectURL(file));
  };
  const submit = async () => {
    const needed = Number(quantity);
    if (!item.trim()) { toast.error("Enter the item you need"); return; }
    if (!Number.isInteger(needed) || needed < 1 || needed > 100000) { toast.error("Enter a quantity between 1 and 100,000"); return; }
    const id = crypto.randomUUID(); if (media) await savePendingMedia(id, media);
    enqueue("supply_requests", { id, item_name: item.trim(), quantity_needed: needed, description: description.trim(), place: where.trim() || place, lat: coordsRef.current.lat ?? null, lng: coordsRef.current.lng ?? null, media_pending_id: media ? id : null, media_name: media?.name ?? null, media_type: media ? (media.type.startsWith("video/") ? "video" : "image") : null, created_at: new Date().toISOString() });
    window.dispatchEvent(new Event("raven:supplies")); setItem(""); setQuantity(""); setDescription(""); setWhere(""); clearMedia(); setOpen(false);
    toast.success("Supply request shared", { description: navigator.onLine ? "Nearby people can now offer items." : "Saved offline and will upload when connected." });
  };
  const pledge = (request: SupplyRequest) => {
    const remaining = request.quantityNeeded - request.quantityPledged; const amount = Number(giving[request.id]);
    if (!Number.isInteger(amount) || amount < 1 || amount > remaining) { toast.error(`Enter a quantity from 1 to ${remaining}`); return; }
    enqueue("supply_pledges", { id: crypto.randomUUID(), request_id: request.id, quantity: amount });
    setRequests((current) => current.map((entry) => entry.id === request.id ? { ...entry, quantityPledged: entry.quantityPledged + amount } : entry));
    setGiving((current) => ({ ...current, [request.id]: "" })); toast.success(`You offered ${amount} ${request.itemName}`);
  };

  return <section className="panel mt-4 p-4">
    <div className="flex items-center justify-between gap-3"><div className="min-w-0"><h2 className="flex items-center gap-2 text-sm font-semibold"><PackagePlus className="h-4 w-4 text-primary" /> Supply requests</h2><p className="label-mono text-muted-foreground">Request essentials or pledge what you can give</p></div><Button size="sm" variant={open ? "secondary" : "default"} onClick={() => setOpen((value) => !value)}>{open ? "Close" : "Request items"}</Button></div>
    {open && <div className="mt-4 space-y-3 rounded-lg border border-border bg-secondary/25 p-3">
      <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-2"><Input value={item} maxLength={100} onChange={(e) => setItem(e.target.value)} placeholder="Item needed (food packets)" /><Input value={quantity} onChange={(e) => setQuantity(e.target.value)} type="number" min="1" max="100000" inputMode="numeric" placeholder="Quantity" /></div>
      <Textarea value={description} maxLength={2000} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="Who needs it and any important details…" /><Input value={where} onChange={(e) => setWhere(e.target.value)} placeholder={`Where? (default: ${place})`} />
      <input ref={fileRef} type="file" accept="image/*,video/*" className="hidden" onChange={(e) => pickMedia(e.target.files?.[0])} />
      {media && mediaUrl ? <div className="relative overflow-hidden rounded-md border border-border bg-background">{media.type.startsWith("video/") ? <video src={mediaUrl} controls className="h-44 w-full object-cover" /> : <img src={mediaUrl} alt="Request attachment preview" className="h-44 w-full object-cover" />}<Button size="icon" variant="secondary" aria-label="Remove attachment" className="absolute right-2 top-2 h-8 w-8" onClick={clearMedia}><X className="h-4 w-4" /></Button></div> : <Button variant="secondary" className="w-full" onClick={() => fileRef.current?.click()}><Paperclip className="h-4 w-4" /> Add photo or video</Button>}
      <Button className="w-full" onClick={() => void submit()}>Share supply request</Button>
    </div>}
    <ul className="mt-4 space-y-3">{requests.map((request) => { const supplied = Math.min(request.quantityPledged, request.quantityNeeded); const remaining = request.quantityNeeded - supplied; const complete = remaining === 0; return <li key={request.id} className="overflow-hidden rounded-lg border border-border bg-card/70">
      {request.mediaUrl && request.mediaType === "video" && <video src={request.mediaUrl} controls preload="metadata" className="h-44 w-full object-cover" />}{request.mediaUrl && request.mediaType === "image" && <img src={request.mediaUrl} alt={`Request for ${request.itemName}`} className="h-44 w-full object-cover" />}
      <div className="p-3"><div className="flex items-start justify-between gap-3"><h3 className="min-w-0 text-base font-bold">{request.itemName}</h3><span className={`label-mono shrink-0 ${complete ? "text-safe" : "text-muted-foreground"}`}>{complete ? "fulfilled" : request.pending ? "waiting to sync" : timeAgo(request.createdAt)}</span></div>{request.description && <p className="mt-1 text-sm text-muted-foreground">{request.description}</p>}<p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3.5 w-3.5" /> {request.place}</p>
      <div className="mt-4 flex items-baseline justify-between gap-2"><strong className="text-sm tabular-nums">{supplied} of {request.quantityNeeded} supplied</strong><span className="text-xs font-medium text-primary">{remaining} left</span></div><Progress value={(supplied / request.quantityNeeded) * 100} className="mt-2 h-2.5" aria-label={`${supplied} of ${request.quantityNeeded} supplied`} />
      {!complete && !request.pending && <div className="mt-3 flex gap-2"><Input className="min-w-0" value={giving[request.id] ?? ""} onChange={(e) => setGiving((current) => ({ ...current, [request.id]: e.target.value }))} type="number" min="1" max={remaining} inputMode="numeric" placeholder={`I can give (max ${remaining})`} /><Button onClick={() => pledge(request)}><HandHeart className="h-4 w-4" /> Give</Button></div>}</div></li>; })}{requests.length === 0 && <li className="py-6 text-center text-sm text-muted-foreground">No active supply requests nearby.</li>}</ul>
  </section>;
}