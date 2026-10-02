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
  lat?: number | undefined;
  lng?: number | undefined;
  pending?: boolean;
};

/** Reports waiting on this phone (offline store) — cloud reports are fetched separately. */
export function loadReports(): CommunityReport[] {
  return [];
}

export function saveReports(_reports: CommunityReport[]) {
  /* reports now live in the cloud; offline copies sit in the sync outbox */
}

export function timeAgo(ts: number): string {
  const mins = Math.max(1, Math.round((Date.now() - ts) / 60000));
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} h ago`;
  return `${Math.round(hrs / 24)} d ago`;
}
