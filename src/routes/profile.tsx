import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  UserRound,
  ShieldCheck,
  Radio,
  Heart,
  Phone,
  QrCode,
  ChevronRight,
  Pencil,
  Save,
  X,
  Stethoscope,
  Pill,
  Scissors,
  Activity,
  Accessibility,
  FileText,
  BadgeCheck,
  CalendarDays,
  Ruler,
  Weight,
  AlertTriangle,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  ageFromDob,
  loadMedicalProfile,
  saveMedicalProfile,
  type MedicalProfile,
  emptyMedicalProfile,
} from "@/lib/medical-profile";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Your Profile — Mesh ID & Medical Info | RAVEN" },
      {
        name: "description",
        content:
          "Manage your mesh identity, encryption key and a full medical record — blood group, allergies, medications, conditions and emergency contacts shared automatically with an SOS.",
      },
      { property: "og:title", content: "Your Profile — Mesh ID & Medical Info" },
      {
        property: "og:description",
        content: "Mesh identity, encryption key and complete emergency medical details.",
      },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const [profile, setProfile] = useState<MedicalProfile>(emptyMedicalProfile);
  const [draft, setDraft] = useState<MedicalProfile>(emptyMedicalProfile);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    const p = loadMedicalProfile();
    setProfile(p);
    setDraft(p);
  }, []);

  const set = (k: keyof MedicalProfile) => (v: string) =>
    setDraft((d) => ({ ...d, [k]: v }));

  function save() {
    const trimmed = Object.fromEntries(
      Object.entries(draft).map(([k, v]) => [k, String(v).slice(0, 500).trim()]),
    ) as MedicalProfile;
    setProfile(trimmed);
    setDraft(trimmed);
    saveMedicalProfile(trimmed);
    setEditing(false);
    toast.success("Medical information saved on this device");
  }

  return (
    <AppShell>
      <section className="panel flex items-center gap-4 p-5">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/15 ring-1 ring-primary/40">
          <UserRound className="h-7 w-7 text-primary" />
        </span>
        <div>
          <h1 className="font-display text-xl font-bold tracking-tight">
            {profile.fullName || "Unnamed node"}
          </h1>
          <p className="label-mono text-muted-foreground">node id · BM-7F2A-91C4</p>
          <Badge variant="outline" className="label-mono mt-2 border-safe/40 text-safe">
            verified civilian
          </Badge>
        </div>
      </section>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Row icon={Heart} label="Blood group" value={profile.bloodGroup} />
        <Row icon={AlertTriangle} label="Allergies" value={profile.allergies} />
        <Row
          icon={Phone}
          label="Emergency contact"
          value={`${profile.contact1Name} · ${profile.contact1Phone}`}
        />
        <Row icon={Radio} label="Relay mode" value="On · forwards for 3 hops" />
      </div>

      {/* Medical & emergency information */}
      <section className="panel mt-4 p-4 sm:p-5">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight">
              Medical &amp; emergency information
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Attached to every SOS you broadcast, so responders see it before they reach you.
              Stored only on this device.
            </p>
          </div>
          {editing ? (
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDraft(profile);
                  setEditing(false);
                }}
              >
                <X className="mr-1 h-4 w-4" /> Cancel
              </Button>
              <Button size="sm" onClick={save}>
                <Save className="mr-1 h-4 w-4" /> Save
              </Button>
            </div>
          ) : (
            <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
              <Pencil className="mr-1 h-4 w-4" /> Edit
            </Button>
          )}
        </header>

        <Group title="Identity">
          <Field icon={UserRound} label="Full name" value={profile.fullName} editing={editing} draft={draft.fullName} onChange={set("fullName")} />
          <Field
            icon={CalendarDays}
            label="Date of birth"
            type="date"
            value={`${profile.dob || "—"}${profile.dob ? ` · ${ageFromDob(profile.dob)}` : ""}`}
            editing={editing}
            draft={draft.dob}
            onChange={set("dob")}
          />
          <Field icon={Heart} label="Blood group" value={profile.bloodGroup} editing={editing} draft={draft.bloodGroup} onChange={set("bloodGroup")} placeholder="O+" />
          <Field icon={UserRound} label="Gender" value={profile.gender} editing={editing} draft={draft.gender} onChange={set("gender")} />
          <Field icon={Ruler} label="Height" value={profile.height} editing={editing} draft={draft.height} onChange={set("height")} placeholder="176 cm" />
          <Field icon={Weight} label="Weight" value={profile.weight} editing={editing} draft={draft.weight} onChange={set("weight")} placeholder="68 kg" />
        </Group>

        <Group title="Clinical">
          <Field icon={AlertTriangle} label="Allergies" value={profile.allergies} editing={editing} draft={draft.allergies} onChange={set("allergies")} multiline critical />
          <Field icon={Stethoscope} label="Medical conditions" value={profile.conditions} editing={editing} draft={draft.conditions} onChange={set("conditions")} multiline />
          <Field icon={Pill} label="Current medications" value={profile.medications} editing={editing} draft={draft.medications} onChange={set("medications")} multiline />
          <Field icon={Scissors} label="Previous major surgeries" value={profile.surgeries} editing={editing} draft={draft.surgeries} onChange={set("surgeries")} multiline />
          <Field icon={FileText} label="Previous medical history" value={profile.history} editing={editing} draft={draft.history} onChange={set("history")} multiline />
          <Field icon={Activity} label="Chronic conditions" value={profile.chronic} editing={editing} draft={draft.chronic} onChange={set("chronic")} multiline />
          <Field icon={Accessibility} label="Disabilities / special requirements" value={profile.disabilities} editing={editing} draft={draft.disabilities} onChange={set("disabilities")} multiline />
          <Field icon={BadgeCheck} label="Organ donor status" value={profile.organDonor} editing={editing} draft={draft.organDonor} onChange={set("organDonor")} placeholder="Yes / No" />
          <Field icon={ShieldCheck} label="Emergency medical notes" value={profile.notes} editing={editing} draft={draft.notes} onChange={set("notes")} multiline critical />
        </Group>

        <Group title="Contacts & coverage">
          <Field icon={Stethoscope} label="Doctor contact number" value={profile.doctorPhone} editing={editing} draft={draft.doctorPhone} onChange={set("doctorPhone")} type="tel" />
          <Field icon={FileText} label="Insurance ID / policy number" value={profile.insuranceId} editing={editing} draft={draft.insuranceId} onChange={set("insuranceId")} />
          <Field icon={Users} label="Emergency contact 1 — name" value={profile.contact1Name} editing={editing} draft={draft.contact1Name} onChange={set("contact1Name")} />
          <Field icon={Phone} label="Emergency contact 1 — phone" value={profile.contact1Phone} editing={editing} draft={draft.contact1Phone} onChange={set("contact1Phone")} type="tel" />
          <Field icon={Users} label="Emergency contact 2 — name" value={profile.contact2Name} editing={editing} draft={draft.contact2Name} onChange={set("contact2Name")} />
          <Field icon={Phone} label="Emergency contact 2 — phone" value={profile.contact2Phone} editing={editing} draft={draft.contact2Phone} onChange={set("contact2Phone")} type="tel" />
        </Group>
      </section>

      <section className="panel mt-4 flex items-center justify-between gap-3 p-4">
        <div>
          <p className="label-mono text-muted-foreground">encryption key</p>
          <p className="mt-1 break-all font-mono text-xs">x25519:9f4c…a71b</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Share in person so peers can verify you offline.
          </p>
        </div>
        <Button variant="secondary" size="icon" aria-label="Show key QR">
          <QrCode className="h-4 w-4" />
        </Button>
      </section>

      <Link
        to="/settings"
        className="panel mt-4 flex items-center justify-between p-4 transition-colors hover:border-primary/40"
      >
        <span className="text-sm font-medium">Settings</span>
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
      </Link>
    </AppShell>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-5">
      <p className="label-mono text-muted-foreground">{title}</p>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">{children}</div>
    </div>
  );
}

function Field({
  icon: Icon,
  label,
  value,
  editing,
  draft,
  onChange,
  multiline,
  critical,
  type = "text",
  placeholder,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  editing: boolean;
  draft: string;
  onChange: (v: string) => void;
  multiline?: boolean;
  critical?: boolean;
  type?: string;
  placeholder?: string;
}) {
  const id = label.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  return (
    <div
      className={`rounded-lg border p-3 ${
        critical ? "border-danger/40 bg-danger/5" : "border-border bg-card/40"
      } ${multiline ? "sm:col-span-2" : ""}`}
    >
      <Label htmlFor={id} className="label-mono flex items-center gap-2 text-muted-foreground">
        <Icon className={`h-4 w-4 ${critical ? "text-danger" : "text-accent"}`} />
        {label}
      </Label>
      {editing ? (
        multiline ? (
          <Textarea
            id={id}
            rows={2}
            maxLength={500}
            value={draft}
            placeholder={placeholder}
            onChange={(e) => onChange(e.target.value)}
            className="mt-2"
          />
        ) : (
          <Input
            id={id}
            type={type}
            maxLength={120}
            value={draft}
            placeholder={placeholder}
            onChange={(e) => onChange(e.target.value)}
            className="mt-2"
          />
        )
      ) : (
        <p className="mt-1.5 text-sm font-medium break-words">{value || "—"}</p>
      )}
    </div>
  );
}

function Row({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}) {
  return (
    <div className="panel flex items-center gap-3 p-4">
      <Icon className="h-5 w-5 text-accent" />
      <div className="min-w-0">
        <p className="label-mono text-muted-foreground">{label}</p>
        <p className="truncate text-sm font-medium">{value || "—"}</p>
      </div>
    </div>
  );
}
