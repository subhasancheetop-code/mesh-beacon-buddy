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
  contact1Name: string;
  contact1Phone: string;
  contact2Name: string;
  contact2Phone: string;
};

export const emptyMedicalProfile: MedicalProfile = {
  fullName: "Aditya Sharma",
  dob: "1999-04-12",
  bloodGroup: "O+",
  gender: "Male",
  height: "176 cm",
  weight: "68 kg",
  allergies: "Penicillin, dust mites",
  conditions: "Asthma",
  medications: "Salbutamol inhaler (as needed)",
  surgeries: "Appendectomy — 2016",
  history: "Dengue fever — 2021, fully recovered",
  chronic: "Mild asthma since childhood",
  disabilities: "None",
  organDonor: "Yes",
  notes: "Inhaler kept in the front pocket of my backpack.",
  doctorPhone: "+91 98765 43210",
  insuranceId: "HLTH-IN-4471-2298",
  contact1Name: "Maa",
  contact1Phone: "+91 98765 00210",
  contact2Name: "Rohit (brother)",
  contact2Phone: "+91 90123 55871",
};

const KEY = "raven.medical-profile";

export function loadMedicalProfile(): MedicalProfile {
  if (typeof window === "undefined") return emptyMedicalProfile;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return emptyMedicalProfile;
    return { ...emptyMedicalProfile, ...(JSON.parse(raw) as Partial<MedicalProfile>) };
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
