export type ZoneLevel = "green" | "yellow" | "orange" | "red";

export const zoneMeta: Record<
  ZoneLevel,
  { label: string; text: string; bg: string; ring: string; hex: string }
> = {
  green: {
    label: "Safe",
    text: "text-safe",
    bg: "bg-safe/15",
    ring: "ring-safe/40",
    hex: "var(--safe)",
  },
  yellow: {
    label: "Caution",
    text: "text-caution",
    bg: "bg-caution/15",
    ring: "ring-caution/40",
    hex: "var(--caution)",
  },
  orange: {
    label: "High risk",
    text: "text-warning",
    bg: "bg-warning/15",
    ring: "ring-warning/40",
    hex: "var(--warning)",
  },
  red: {
    label: "Critical",
    text: "text-danger",
    bg: "bg-danger/15",
    ring: "ring-danger/40",
    hex: "var(--danger)",
  },
};

export type Peer = {
  id: string;
  name: string;
  hops: number;
  distance: number;
  battery: number;
  role: "civilian" | "rescuer" | "medic" | "relay";
};

export const peers: Peer[] = [
  { id: "p1", name: "Aarav K.", hops: 1, distance: 42, battery: 78, role: "civilian" },
  { id: "p2", name: "Unit R-14", hops: 1, distance: 96, battery: 91, role: "rescuer" },
  { id: "p3", name: "Meera S.", hops: 2, distance: 168, battery: 34, role: "civilian" },
  { id: "p4", name: "Medic 07", hops: 2, distance: 205, battery: 64, role: "medic" },
  { id: "p5", name: "Relay Node B", hops: 3, distance: 240, battery: 55, role: "relay" },
  { id: "p6", name: "Ishan T.", hops: 3, distance: 248, battery: 12, role: "civilian" },
];

export type MeshMessage = {
  id: string;
  author: string;
  body: string;
  time: string;
  self?: boolean;
  sos?: boolean;
  hops: number;
};

export const initialMessages: MeshMessage[] = [
  {
    id: "m1",
    author: "Unit R-14",
    body: "Rescue team moving north on Sector 4. Keep the channel clear for SOS traffic.",
    time: "06:02",
    hops: 1,
  },
  {
    id: "m2",
    author: "Meera S.",
    body: "Water level rising near the old bridge. Do not cross.",
    time: "06:07",
    hops: 2,
  },
  {
    id: "m3",
    author: "Aarav K.",
    body: "SOS — trapped on 2nd floor, 3 people, one injured leg. Need stretcher.",
    time: "06:11",
    hops: 1,
    sos: true,
  },
  {
    id: "m4",
    author: "Medic 07",
    body: "Copy that Aarav. ETA 8 minutes. Apply pressure, keep the leg elevated.",
    time: "06:12",
    hops: 2,
  },
];

export type MapPin = {
  id: string;
  label: string;
  kind: "rescuer" | "hospital" | "camp" | "you";
  x: number;
  y: number;
  detail: string;
};

export const mapPins: MapPin[] = [
  { id: "you", label: "You", kind: "you", x: 50, y: 55, detail: "Live · GPS lock 4 m" },
  { id: "r1", label: "Unit R-14", kind: "rescuer", x: 33, y: 34, detail: "Moving · 96 m away" },
  { id: "r2", label: "Medic 07", kind: "rescuer", x: 68, y: 44, detail: "On foot · 205 m away" },
  { id: "r3", label: "Drone Scout", kind: "rescuer", x: 58, y: 74, detail: "Aerial · 310 m away" },
  { id: "h1", label: "Civil Hospital", kind: "hospital", x: 22, y: 66, detail: "Open · 12 beds free" },
  { id: "h2", label: "St. Anne Clinic", kind: "hospital", x: 80, y: 24, detail: "Triage only" },
  { id: "c1", label: "Camp Alpha", kind: "camp", x: 78, y: 78, detail: "Shelter · food · water" },
  { id: "c2", label: "School Refuge", kind: "camp", x: 14, y: 26, detail: "Shelter · 240 people" },
];

export const zones: { id: string; level: ZoneLevel; name: string; note: string; cx: number; cy: number; r: number }[] =
  [
    { id: "z1", level: "red", name: "Sector 4 — Riverfront", note: "Flash flooding, structural collapse", cx: 36, cy: 40, r: 22 },
    { id: "z2", level: "orange", name: "Sector 6 — Market Rd", note: "Gas leak reported, avoid ignition", cx: 70, cy: 40, r: 17 },
    { id: "z3", level: "yellow", name: "Sector 9 — Hill Colony", note: "Loose debris, limited access", cx: 55, cy: 76, r: 18 },
    { id: "z4", level: "green", name: "Sector 11 — Camp Belt", note: "Secured, relief operational", cx: 84, cy: 78, r: 14 },
  ];

export const helpTypes = [
  "Medical",
  "Trapped",
  "Fire",
  "Food & water",
  "Evacuation",
  "Missing person",
] as const;