export type ReportCategory =
  | "Unsafe water"
  | "Food shortage"
  | "Medicine needed"
  | "Power outage"
  | "Blocked road"
  | "Other";

export const reportCategories: ReportCategory[] = [
  "Unsafe water",
  "Food shortage",
  "Medicine needed",
  "Power outage",
  "Blocked road",
  "Other",
];

export type CommunityReport = {
  id: string;
  category: ReportCategory;
  description: string;
  place: string;
  photo?: string | null;
  createdAt: number;
  helpers: number;
  lat?: number;
  lng?: number;
};

const KEY = "raven.community-reports";

const seed: CommunityReport[] = [
  {
    id: "r-seed-1",
    category: "Unsafe water",
    description: "Tap water in Block C is muddy and smells of sewage. Families are drinking it.",
    place: "Block C, Sector 6",
    photo: null,
    createdAt: Date.now() - 1000 * 60 * 42,
    helpers: 3,
  },
  {
    id: "r-seed-2",
    category: "Medicine needed",
    description: "Insulin needed for two elderly residents at the school shelter.",
    place: "School Refuge, Sector 11",
    photo: null,
    createdAt: Date.now() - 1000 * 60 * 95,
    helpers: 1,
  },
];

export function loadReports(): CommunityReport[] {
  if (typeof window === "undefined") return seed;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return seed;
    return JSON.parse(raw) as CommunityReport[];
  } catch {
    return seed;
  }
}

export function saveReports(reports: CommunityReport[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(reports));
  } catch {
    /* storage unavailable */
  }
}

export function timeAgo(ts: number): string {
  const mins = Math.max(1, Math.round((Date.now() - ts) / 60000));
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} h ago`;
  return `${Math.round(hrs / 24)} d ago`;
}
