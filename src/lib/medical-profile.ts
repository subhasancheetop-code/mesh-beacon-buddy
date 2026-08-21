export type EmergencyContact = {
  id: string;
  name: string;
  phone: string;
  relation: string;
};

export type MedicalProfile = {
  fullName: string;
  dob: string;
  bloodGroup: string;
  gender: string;
  height: string;
  weight: string;
  allergies: string;
  conditions: string;
  medications: string;
  surgeries: string;
  history: string;
  chronic: string;
  disabilities: string;
  organDonor: string;
  notes: string;
  doctorPhone: string;
  insuranceId: string;
  contacts: EmergencyContact[];
};

export const emptyMedicalProfile: MedicalProfile = {
  fullName: "",
  dob: "",
  bloodGroup: "",
  gender: "",
  height: "",
  weight: "",
  allergies: "",
  conditions: "",
  medications: "",
  surgeries: "",
  history: "",
  chronic: "",
  disabilities: "",
  organDonor: "",
  notes: "",
  doctorPhone: "",
  insuranceId: "",
  contacts: [
    { id: "c1", name: "", phone: "", relation: "" },
    { id: "c2", name: "", phone: "", relation: "" },
  ],
};

export const NOT_APPLICABLE = "Not applicable";
export const PREFER_NOT = "Prefer not to provide";

/** Fields RAVEN genuinely needs to identify you / run emergency features. */
export const requiredFields = ["fullName", "bloodGroup"] as const;

/** Optional medical fields that can be marked "Not applicable". */
export const optionalMedicalFields = [
  "allergies",
  "conditions",
  "medications",
  "surgeries",
  "history",
  "chronic",
  "disabilities",
  "organDonor",
  "notes",
] as const;

const KEY = "raven.medical-profile";
const SETUP_KEY = "raven.setup-complete";

type LegacyProfile = Partial<MedicalProfile> & {
  contact1Name?: string;
  contact1Phone?: string;
  contact2Name?: string;
  contact2Phone?: string;
};

function normalise(raw: LegacyProfile): MedicalProfile {
  const merged = { ...emptyMedicalProfile, ...raw } as MedicalProfile;
  if (!Array.isArray(raw.contacts)) {
    merged.contacts = [
      { id: "c1", name: raw.contact1Name ?? "", phone: raw.contact1Phone ?? "", relation: "" },
      { id: "c2", name: raw.contact2Name ?? "", phone: raw.contact2Phone ?? "", relation: "" },
    ];
  }
  if (merged.contacts.length === 0) {
    merged.contacts = [{ id: "c1", name: "", phone: "", relation: "" }];
  }
  return merged;
}

export function loadMedicalProfile(): MedicalProfile {
  if (typeof window === "undefined") return emptyMedicalProfile;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return emptyMedicalProfile;
    return normalise(JSON.parse(raw) as LegacyProfile);
  } catch {
    return emptyMedicalProfile;
  }
}

export function saveMedicalProfile(p: MedicalProfile) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* storage unavailable */
  }
}

export function isSetupComplete(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(SETUP_KEY) === "1";
  } catch {
    return true;
  }
}

export function markSetupComplete() {
  try {
    window.localStorage.setItem(SETUP_KEY, "1");
  } catch {
    /* storage unavailable */
  }
}

export function resetProfile() {
  try {
    window.localStorage.removeItem(KEY);
    window.localStorage.removeItem(SETUP_KEY);
  } catch {
    /* storage unavailable */
  }
}

export function newContact(): EmergencyContact {
  return {
    id: `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    name: "",
    phone: "",
    relation: "",
  };
}

const phoneRe = /^[+()\-\s0-9]{7,20}$/;

/** Returns a map of field key → error message. */
export function validateProfile(p: MedicalProfile): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!p.fullName.trim())
    errors["fullName"] = "Enter your full name so responders can identify you.";
  else if (p.fullName.trim().length > 100)
    errors["fullName"] = "Name must be under 100 characters.";
  if (!p.bloodGroup.trim())
    errors["bloodGroup"] = "Blood group is critical for emergency treatment.";
  if (p.dob) {
    const d = new Date(p.dob);
    if (Number.isNaN(d.getTime()) || d > new Date()) errors["dob"] = "Enter a valid date of birth.";
  }
  if (p.doctorPhone.trim() && !phoneRe.test(p.doctorPhone.trim()))
    errors["doctorPhone"] = "Enter a valid phone number.";

  const primary = p.contacts[0];
  if (!primary?.name.trim()) errors["contact.0.name"] = "At least one emergency contact is required.";
  if (!primary?.phone.trim()) errors["contact.0.phone"] = "A contact number is required.";
  p.contacts.forEach((c, i) => {
    if (c.phone.trim() && !phoneRe.test(c.phone.trim()))
      errors[`contact.${i}.phone`] = "Enter a valid phone number.";
    if (c.phone.trim() && !c.name.trim()) errors[`contact.${i}.name`] = "Add a name for this contact.";
  });
  return errors;
}

const completionKeys: (keyof MedicalProfile)[] = [
  "fullName",
  "dob",
  "bloodGroup",
  "gender",
  "height",
  "weight",
  "allergies",
  "conditions",
  "medications",
  "surgeries",
  "history",
  "chronic",
  "disabilities",
  "organDonor",
  "notes",
  "doctorPhone",
  "insuranceId",
];

export const fieldLabels: Record<string, string> = {
  fullName: "Full name",
  dob: "Date of birth",
  bloodGroup: "Blood group",
  gender: "Gender",
  height: "Height",
  weight: "Weight",
  allergies: "Allergies",
  conditions: "Medical conditions",
  medications: "Current medications",
  surgeries: "Previous major surgeries",
  history: "Previous medical history",
  chronic: "Chronic conditions",
  disabilities: "Disabilities / special requirements",
  organDonor: "Organ donor status",
  notes: "Emergency medical notes",
  doctorPhone: "Doctor contact number",
  insuranceId: "Insurance ID / policy number",
  contacts: "Emergency contact",
};

export function profileCompletion(p: MedicalProfile): {
  percent: number;
  missing: string[];
} {
  const missing: string[] = [];
  let filled = 0;
  for (const k of completionKeys) {
    if (String(p[k] ?? "").trim()) filled++;
    else missing.push(fieldLabels[k] ?? String(k));
  }
  const hasContact = p.contacts.some((c) => c.name.trim() && c.phone.trim());
  if (hasContact) filled++;
  else missing.push(fieldLabels["contacts"] ?? "Emergency contact");
  const total = completionKeys.length + 1;
  return { percent: Math.round((filled / total) * 100), missing };
}

export function ageFromDob(dob: string): string {
  if (!dob) return "—";
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return "—";
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age >= 0 && age < 130 ? `${age} yrs` : "—";
}
