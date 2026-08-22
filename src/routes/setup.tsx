import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Radio, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { MedicalFields } from "@/components/MedicalFields";
import {
  loadMedicalProfile,
  saveMedicalProfile,
  validateProfile,
  markSetupComplete,
  isSetupComplete,
  type MedicalProfile,
  type EmergencyContact,
} from "@/lib/medical-profile";

export const Route = createFileRoute("/setup")({
  head: () => ({
    meta: [
      { title: "Set up your RAVEN profile — Medical & Emergency Info" },
      {
        name: "description",
        content:
          "First-time setup for RAVEN: enter your identity, blood group, allergies, medications and emergency contacts so they attach to every SOS broadcast. Stored only on this device.",
      },
      { property: "og:title", content: "Set up your RAVEN profile" },
      {
        property: "og:description",
        content: "Enter your medical and emergency information for first-time RAVEN setup.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SetupPage,
});

function SetupPage() {
  const navigate = useNavigate();
  const [draft, setDraft] = useState<MedicalProfile>(loadMedicalProfile);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // If setup was already completed, there's nothing to do here.
  useEffect(() => {
    if (isSetupComplete()) {
      void navigate({ to: "/" });
    }
  }, [navigate]);

  const set = (k: keyof MedicalProfile) => (v: string) =>
    setDraft((d) => ({ ...d, [k]: v }));
  const setContacts = (contacts: EmergencyContact[]) =>
    setDraft((d) => ({ ...d, contacts }));

  function complete() {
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
    saveMedicalProfile(trimmed);
    markSetupComplete();
    toast.success("Your RAVEN profile is ready.");
    void navigate({ to: "/" });
  }

  return (
    <AppShell>
      <section className="panel p-5">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/15 ring-1 ring-primary/40">
            <Radio className="h-6 w-6 text-primary" />
          </span>
          <div>
            <h1 className="font-display text-xl font-bold tracking-tight">Welcome to RAVEN</h1>
            <p className="label-mono text-muted-foreground">first-time setup</p>
          </div>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Enter your medical and emergency information. It is stored only on this device and
          attached to every SOS you broadcast, so responders can help you faster — even with no
          internet. You can change anything later from your profile.
        </p>
      </section>

      <section className="panel mt-4 p-4 sm:p-5">
        <header className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight">
              Medical & emergency information
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Fields marked <span className="text-danger">*</span> are required. Medical fields can
              be marked “Not applicable”.
            </p>
          </div>
        </header>

        <MedicalFields
          profile={draft}
          draft={draft}
          editing={true}
          errors={errors}
          set={set}
          setContacts={setContacts}
        />

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <Button onClick={complete} className="gap-2">
            <ShieldCheck className="h-4 w-4" /> Complete setup
          </Button>
        </div>
      </section>
    </AppShell>
  );
}
