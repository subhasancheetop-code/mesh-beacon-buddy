import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Camera, Megaphone, MapPin, HandHeart, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  reportCategories,
  timeAgo,
  type CommunityReport,
  type ReportCategory,
} from "@/lib/reports";
import { enqueue, fetchCloudReports, pendingReports } from "@/lib/sync";
import { supabase } from "@/integrations/supabase/client";

export function CommunityReports({ place }: { place: string }) {
  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<ReportCategory>("Unsafe water");
  const [description, setDescription] = useState("");
  const [where, setWhere] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const coordsRef = useRef<{ lat?: number; lng?: number }>({});
  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      (p) => (coordsRef.current = { lat: p.coords.latitude, lng: p.coords.longitude }),
      () => undefined,
    );
  }, []);

  useEffect(() => {
    let alive = true;
    const sync = async () => {
      const cloud = await fetchCloudReports();
      const pending = pendingReports();
      if (alive) setReports([...pending, ...cloud.filter((c) => !pending.some((p) => p.id === c.id))]);
    };
    void sync();
    window.addEventListener("raven:reports", sync);
    const channel = supabase
      .channel("community-reports")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "community_reports" }, () => void sync())
      .subscribe();
    return () => {
      alive = false;
      window.removeEventListener("raven:reports", sync);
      void supabase.removeChannel(channel);
    };
  }, []);

  const persist = (next: CommunityReport[]) => setReports(next);

  const pickPhoto = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 3_000_000) {
      toast.error("Photo is too large", { description: "Please pick an image under 3 MB." });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPhoto(String(reader.result));
    reader.readAsDataURL(file);
  };

  const submit = () => {
    if (!description.trim()) {
      toast.error("Describe the problem so people know how to help.");
      return;
    }
    const report: CommunityReport = {
      id: crypto.randomUUID(),
      category,
      description: description.trim(),
      place: where.trim() || place,
      photo,
      createdAt: Date.now(),
      helpers: 0,
      ...coordsRef.current,
    };
    persist([{ ...report, pending: true }, ...reports]);
    enqueue("community_reports", {
      id: report.id,
      category: report.category,
      description: report.description,
      place: report.place,
      photo: report.photo ?? null,
      lat: report.lat ?? null,
      lng: report.lng ?? null,
      created_at: new Date(report.createdAt).toISOString(),
    });
    window.dispatchEvent(new Event("raven:reports"));
    setDescription("");
    setWhere("");
    setPhoto(null);
    setOpen(false);
    toast.success("Report shared with your area", {
      description: "Nearby people and authorities on the mesh can now see it.",
    });
  };

  return (
    <section className="panel mt-4 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Megaphone className="h-4 w-4 text-warning" /> Community reports
          </h2>
          <p className="label-mono text-muted-foreground">
            Non-emergency problems your neighbours can help with
          </p>
        </div>
        <Button size="sm" variant={open ? "secondary" : "default"} onClick={() => setOpen(!open)}>
          {open ? "Close" : "File a report"}
        </Button>
      </div>

      {open && (
        <div className="mt-4 space-y-3 rounded-lg border border-border bg-secondary/25 p-3">
          <div className="flex flex-wrap gap-2">
            {reportCategories.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${
                  category === c
                    ? "border-primary/60 bg-primary/15 text-primary"
                    : "border-border bg-background/40 text-muted-foreground hover:text-foreground"
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What is wrong, who is affected, what is needed…"
            rows={3}
          />
          <Input
            value={where}
            onChange={(e) => setWhere(e.target.value)}
            placeholder={`Where? (default: ${place})`}
          />

          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => pickPhoto(e.target.files?.[0])}
          />

          {photo ? (
            <div className="relative">
              <img src={photo} alt="Report attachment" className="h-40 w-full rounded-md object-cover" />
              <Button
                size="icon"
                variant="secondary"
                aria-label="Remove photo"
                className="absolute right-2 top-2 h-8 w-8"
                onClick={() => setPhoto(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <Button variant="secondary" className="w-full" onClick={() => fileRef.current?.click()}>
              <Camera className="h-4 w-4" /> Add a photo
            </Button>
          )}

          <Button className="w-full" onClick={submit}>
            Share with my area
          </Button>
        </div>
      )}

      <ul className="mt-4 space-y-3">
        {reports.map((r) => (
          <li key={r.id} className="rounded-lg border border-border bg-card/70 p-3">
            <div className="flex items-start justify-between gap-2">
              <Badge variant="outline" className="label-mono border-warning/40 text-warning">
                {r.category}
              </Badge>
              <span className="label-mono text-muted-foreground">
                {r.pending ? "waiting to sync · " : ""}
                {timeAgo(r.createdAt)}
              </span>
            </div>
            {r.photo && (
              <img src={r.photo} alt="" className="mt-2 h-36 w-full rounded-md object-cover" />
            )}
            <p className="mt-2 text-sm leading-relaxed">{r.description}</p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <p className="label-mono flex items-center gap-1 text-muted-foreground">
                <MapPin className="h-3 w-3" /> {r.place}
              </p>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  persist(
                    reports.map((x) => (x.id === r.id ? { ...x, helpers: x.helpers + 1 } : x)),
                  );
                  toast.success("You're marked as helping", {
                    description: "The reporter and nearby responders were notified.",
                  });
                }}
              >
                <HandHeart className="h-4 w-4" /> I can help · {r.helpers}
              </Button>
            </div>
          </li>
        ))}
        {reports.length === 0 && (
          <li className="py-6 text-center text-sm text-muted-foreground">
            No reports in your area yet.
          </li>
        )}
      </ul>
    </section>
  );
}
