import {
  UserRound,
  Heart,
  Phone,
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
  ShieldCheck,
  Plus,
  Trash2,
  ArrowUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  ageFromDob,
  newContact,
  NOT_APPLICABLE,
  PREFER_NOT,
  type EmergencyContact,
  type MedicalProfile,
} from "@/lib/medical-profile";

export function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-5">
      <p className="label-mono text-muted-foreground">{title}</p>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">{children}</div>
    </div>
  );
}

export function Field({
  icon: Icon,
  label,
  value,
  editing,
  draft,
  onChange,
  multiline,
  critical,
  required,
  optional,
  error,
  type = "text",
  placeholder,
  hint,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  editing: boolean;
  draft: string;
  onChange: (v: string) => void;
  multiline?: boolean | undefined;
  critical?: boolean | undefined;
  required?: boolean | undefined;
  optional?: boolean | undefined;
  error?: string | undefined;
  type?: string | undefined;
  placeholder?: string | undefined;
  hint?: string | undefined;
}) {
  const id = label.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  return (
    <div
      className={`rounded-lg border p-3 ${
        error
          ? "border-danger bg-danger/10"
          : critical
            ? "border-danger/40 bg-danger/5"
            : "border-border bg-card/40"
      } ${multiline ? "sm:col-span-2" : ""}`}
    >
      <Label htmlFor={id} className="label-mono flex items-center gap-2 text-muted-foreground">
        <Icon className={`h-4 w-4 ${critical ? "text-danger" : "text-accent"}`} />
        {label}
        {required && <span className="text-danger">*</span>}
        {optional && !required && (
          <Badge variant="outline" className="label-mono border-border/70 px-1.5 py-0">
            optional
          </Badge>
        )}
      </Label>
      {editing ? (
        <>
          {multiline ? (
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
          )}
          {optional && (
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onChange(NOT_APPLICABLE)}
                className="label-mono rounded-md border border-border/70 px-2 py-1 text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
              >
                {NOT_APPLICABLE}
              </button>
              <button
                type="button"
                onClick={() => onChange(PREFER_NOT)}
                className="label-mono rounded-md border border-border/70 px-2 py-1 text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
              >
                {PREFER_NOT}
              </button>
            </div>
          )}
          {hint && !error && <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>}
          {error && <p className="mt-1.5 text-xs font-medium text-danger">{error}</p>}
        </>
      ) : (
        <p className="mt-1.5 break-words text-sm font-medium">{value || "—"}</p>
      )}
    </div>
  );
}

export function ContactsEditor({
  contacts,
  editing,
  errors,
  onChange,
}: {
  contacts: EmergencyContact[];
  editing: boolean;
  errors: Record<string, string>;
  onChange: (next: EmergencyContact[]) => void;
}) {
  function update(i: number, patch: Partial<EmergencyContact>) {
    onChange(contacts.map((c, idx) => (idx === i ? { ...c, ...patch } : c)));
  }
  function remove(i: number) {
    onChange(contacts.filter((_, idx) => idx !== i));
  }
  function promote(i: number) {
    if (i === 0) return;
    const next = [...contacts];
    const prev = next[i - 1]!;
    next[i - 1] = next[i]!;
    next[i] = prev;
    onChange(next);
  }

  return (
    <div className="mt-5">
      <div className="flex items-center justify-between">
        <p className="label-mono text-muted-foreground">Emergency contacts</p>
        {editing && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => onChange([...contacts, newContact()])}
          >
            <Plus className="mr-1 h-4 w-4" /> Add contact
          </Button>
        )}
      </div>
      <div className="mt-2 space-y-3">
        {contacts.length === 0 && (
          <p className="rounded-lg border border-border bg-card/40 p-3 text-sm text-muted-foreground">
            No emergency contacts yet.
          </p>
        )}
        {contacts.map((c, i) => {
          const nameErr = errors[`contact.${i}.name`];
          const phoneErr = errors[`contact.${i}.phone`];
          return (
            <div
              key={c.id}
              className={`rounded-lg border p-3 ${
                nameErr || phoneErr ? "border-danger bg-danger/10" : "border-border bg-card/40"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="label-mono flex items-center gap-2 text-muted-foreground">
                  <Users className="h-4 w-4 text-accent" />
                  {i === 0 ? "primary contact" : `contact ${i + 1}`}
                  {i === 0 && <span className="text-danger">*</span>}
                </span>
                {editing && (
                  <span className="flex gap-1">
                    {i > 0 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Raise priority"
                        onClick={() => promote(i)}
                      >
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                    )}
                    {contacts.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Remove contact"
                        onClick={() => remove(i)}
                      >
                        <Trash2 className="h-4 w-4 text-danger" />
                      </Button>
                    )}
                  </span>
                )}
              </div>

              {editing ? (
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  <Input
                    aria-label={`Contact ${i + 1} name`}
                    maxLength={120}
                    value={c.name}
                    placeholder="Name"
                    onChange={(e) => update(i, { name: e.target.value })}
                  />
                  <Input
                    aria-label={`Contact ${i + 1} phone`}
                    type="tel"
                    maxLength={20}
                    value={c.phone}
                    placeholder="Phone number"
                    onChange={(e) => update(i, { phone: e.target.value })}
                  />
                  <Input
                    aria-label={`Contact ${i + 1} relationship`}
                    maxLength={60}
                    value={c.relation}
                    placeholder="Relationship (optional)"
                    onChange={(e) => update(i, { relation: e.target.value })}
                  />
                </div>
              ) : (
                <p className="mt-1.5 break-words text-sm font-medium">
                  {c.name || c.phone
                    ? `${c.name || "—"} · ${c.phone || "—"}${c.relation ? ` · ${c.relation}` : ""}`
                    : "—"}
                </p>
              )}
              {(nameErr || phoneErr) && (
                <p className="mt-1.5 text-xs font-medium text-danger">{nameErr ?? phoneErr}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function MedicalFields({
  profile,
  draft,
  editing,
  errors,
  set,
  setContacts,
}: {
  profile: MedicalProfile;
  draft: MedicalProfile;
  editing: boolean;
  errors: Record<string, string>;
  set: (k: keyof MedicalProfile) => (v: string) => void;
  setContacts: (next: EmergencyContact[]) => void;
}) {
  const f = (k: keyof MedicalProfile) => String(profile[k] ?? "");
  const d = (k: keyof MedicalProfile) => String(draft[k] ?? "");

  return (
    <>
      <Group title="Identity">
        <Field
          icon={UserRound}
          label="Full name"
          required
          value={f("fullName")}
          editing={editing}
          draft={d("fullName")}
          onChange={set("fullName")}
          placeholder="e.g. your legal full name"
          error={errors["fullName"]}
        />
        <Field
          icon={CalendarDays}
          label="Date of birth"
          type="date"
          value={f("dob") ? `${f("dob")} · ${ageFromDob(f("dob"))}` : ""}
          editing={editing}
          draft={d("dob")}
          onChange={set("dob")}
          error={errors["dob"]}
          hint="Used to show your age to responders."
        />
        <Field
          icon={Heart}
          label="Blood group"
          required
          value={f("bloodGroup")}
          editing={editing}
          draft={d("bloodGroup")}
          onChange={set("bloodGroup")}
          placeholder="e.g. O+, AB−"
          error={errors["bloodGroup"]}
        />
        <Field
          icon={UserRound}
          label="Gender"
          optional
          value={f("gender")}
          editing={editing}
          draft={d("gender")}
          onChange={set("gender")}
          placeholder="e.g. Female"
        />
        <Field
          icon={Ruler}
          label="Height"
          optional
          value={f("height")}
          editing={editing}
          draft={d("height")}
          onChange={set("height")}
          placeholder="e.g. 170 cm"
        />
        <Field
          icon={Weight}
          label="Weight"
          optional
          value={f("weight")}
          editing={editing}
          draft={d("weight")}
          onChange={set("weight")}
          placeholder="e.g. 65 kg"
        />
      </Group>

      <Group title="Clinical">
        <Field
          icon={AlertTriangle}
          label="Allergies"
          optional
          critical
          multiline
          value={f("allergies")}
          editing={editing}
          draft={d("allergies")}
          onChange={set("allergies")}
          placeholder="e.g. penicillin, peanuts — leave blank or mark not applicable"
        />
        <Field
          icon={Stethoscope}
          label="Medical conditions"
          optional
          multiline
          value={f("conditions")}
          editing={editing}
          draft={d("conditions")}
          onChange={set("conditions")}
          placeholder="e.g. asthma, diabetes"
        />
        <Field
          icon={Pill}
          label="Current medications"
          optional
          multiline
          value={f("medications")}
          editing={editing}
          draft={d("medications")}
          onChange={set("medications")}
          placeholder="Medicine name and dosage"
        />
        <Field
          icon={Scissors}
          label="Previous major surgeries"
          optional
          multiline
          value={f("surgeries")}
          editing={editing}
          draft={d("surgeries")}
          onChange={set("surgeries")}
          placeholder="Procedure and year"
        />
        <Field
          icon={FileText}
          label="Previous medical history"
          optional
          multiline
          value={f("history")}
          editing={editing}
          draft={d("history")}
          onChange={set("history")}
          placeholder="Past illnesses or hospitalisations"
        />
        <Field
          icon={Activity}
          label="Chronic conditions"
          optional
          multiline
          value={f("chronic")}
          editing={editing}
          draft={d("chronic")}
          onChange={set("chronic")}
          placeholder="Long-term conditions needing ongoing care"
        />
        <Field
          icon={Accessibility}
          label="Disabilities / special requirements"
          optional
          multiline
          value={f("disabilities")}
          editing={editing}
          draft={d("disabilities")}
          onChange={set("disabilities")}
          placeholder="Mobility, vision, hearing or other support needs"
        />
        <Field
          icon={BadgeCheck}
          label="Organ donor status"
          optional
          value={f("organDonor")}
          editing={editing}
          draft={d("organDonor")}
          onChange={set("organDonor")}
          placeholder="Yes / No"
        />
        <Field
          icon={ShieldCheck}
          label="Emergency medical notes"
          optional
          critical
          multiline
          value={f("notes")}
          editing={editing}
          draft={d("notes")}
          onChange={set("notes")}
          placeholder="Anything a responder must know immediately"
        />
      </Group>

      <Group title="Contacts & coverage">
        <Field
          icon={Stethoscope}
          label="Doctor contact number"
          optional
          type="tel"
          value={f("doctorPhone")}
          editing={editing}
          draft={d("doctorPhone")}
          onChange={set("doctorPhone")}
          placeholder="+91 00000 00000"
          error={errors["doctorPhone"]}
        />
        <Field
          icon={FileText}
          label="Insurance ID / policy number"
          optional
          value={f("insuranceId")}
          editing={editing}
          draft={d("insuranceId")}
          onChange={set("insuranceId")}
          placeholder="Policy or member number"
        />
      </Group>

      <ContactsEditor
        contacts={editing ? draft.contacts : profile.contacts}
        editing={editing}
        errors={errors}
        onChange={setContacts}
      />
      {editing && (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Phone className="h-3.5 w-3.5" /> The primary contact is alerted first when you broadcast
          an SOS.
        </p>
      )}
    </>
  );
}
