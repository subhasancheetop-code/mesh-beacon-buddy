import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  UserRound,
  Radio,
  Heart,
  Phone,
  QrCode,
  ChevronRight,
  Pencil,
  Save,
  X,
  AlertTriangle,
  Pill,
  Stethoscope,
  RotateCcw,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { MedicalFields } from "@/components/MedicalFields";
import {
  loadMedicalProfile,
  saveMedicalProfile,
  profileCompletion,
  validateProfile,
  resetProfile,
  type MedicalProfile,
  type EmergencyContact,
  emptyMedicalProfile,
} from "@/lib/medical-profile";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Your Profile — Mesh ID & Medical Info | RAVEN" },
      {
        name: "description",
        content:
          "Manage your mesh identity, encryption key and your own medical record — blood group, allergies, medications, conditions and emergency contacts shared with an SOS.",
      },
      { property: "og:title", content: "Your Profile — Mesh ID & Medical Info" },
      {
        property: "og:description",
        content: "Mesh identity, encryption key and your emergency medical details.",
      },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<MedicalProfile>(emptyMedicalProfile);
  const [draft, setDraft] = useState<MedicalProfile>(emptyMedicalProfile);
  const [editing, setEditing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const p = loadMedicalProfile();
    setProfile(p);
    setDraft(p);
  }, []);

  const set = (k: keyof MedicalProfile) => (v: string) =>
    setDraft((d) => ({ ...d, [k]: v }));
  const setContacts = (contacts: EmergencyContact[]) => setDraft((d) => ({ ...d, contacts }));

  function save() {
    const trimmed: MedicalProfile = {
      ...draft,
      contacts: draft.contacts.map((c) => ({
        ...c,
        name: c.name.slice(0, 120).trim(),
        phone: c.phone.slice(0, 20).trim(),
        relation: c.relation.slice(0, 60).trim(),
      })),
    };
    (Object.keys(trimmed) as (keyof MedicalProfile)[]).forEach((k) => {
      if (k !== "contacts") {
        const v = trimmed[k] as unknown;
        trimmed[k] = (typeof v === "string" ? v : String(v ?? "")).slice(0, 500).trim() as never;
      }
    });

    const found = validateProfile(trimmed);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      toast.error("Please fix the highlighted fields");
      return;
    }
    setProfile(trimmed);
    setDraft(trimmed);
    saveMedicalProfile(trimmed);
    setEditing(false);
    toast.success("Medical information saved on this device");
  }

  const { percent, missing } = profileCompletion(profile);
  const primary = profile.contacts[0];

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

      {/* Profile completion */}
      <section className="panel mt-4 p-4">
        <div className="flex items-center justify-between">
          <p className="label-mono text-muted-foreground">profile completion</p>
          <span className="font-display text-sm font-bold text-primary">{percent}% complete</span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-secondary/60">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${percent}%` }} />
        </div>
        {missing.length > 0 && (
          <p className="mt-2 text-xs text-muted-foreground">
            Still missing: {missing.slice(0, 4).join(", ")}
            {missing.length > 4 ? ` +${missing.length - 4} more` : ""}. You can add these any time.
          </p>
        )}
      </section>

      {/* Emergency summary — only what responders need */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Row icon={Heart} label="Blood group" value={profile.bloodGroup} />
        <Row icon={AlertTriangle} label="Allergies" value={profile.allergies} />
        <Row icon={Pill} label="Current medications" value={profile.medications} />
        <Row icon={Stethoscope} label="Medical conditions" value={profile.conditions} />
        <Row
          icon={Phone}
          label="Emergency contact"
          value={primary?.name ? `${primary.name} · ${primary.phone}` : ""}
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
                  setErrors({});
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

        <MedicalFields
          profile={profile}
          draft={draft}
          editing={editing}
          errors={errors}
          set={set}
          setContacts={setContacts}
        />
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

      <section className="panel mt-4 flex items-center justify-between gap-3 border-danger/40 p-4">
        <div>
          <p className="label-mono text-muted-foreground">reset</p>
          <p className="mt-1 text-sm font-medium">Delete profile & redo setup</p>
          <p className="text-xs text-muted-foreground">
            Removes all medical data from this device permanently.
          </p>
        </div>
        <Button
          variant="destructive"
          size="sm"
          onClick={() => {
            if (!window.confirm("Delete your profile and start setup again? This cannot be undone."))
              return;
            resetProfile();
            toast.success("Profile deleted");
            void navigate({ to: "/setup" });
          }}
        >
          <RotateCcw className="mr-1 h-4 w-4" /> Reset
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
        <p className="truncate text-sm font-medium">{value || "Not provided"}</p>
      </div>
    </div>
  );
}
