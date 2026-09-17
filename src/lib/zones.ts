import type { ZoneLevel } from "@/lib/mesh-data";

export type LocalZone = {
  id: string;
  level: ZoneLevel;
  name: string;
  note: string;
  lat: number;
  lng: number;
  radius: number;
};

/**
 * Danger zones anchored to the user's real coordinates. Levels come from the
 * live storm/flood picture supplied by the caller; geometry is local to you.
 */
export function buildLocalZones(
  center: { lat: number; lng: number },
  severity: "low" | "moderate" | "high" | "extreme",
): LocalZone[] {
  const d = 0.012;
  const levels: Record<typeof severity, ZoneLevel[]> = {
    low: ["green", "green", "yellow", "green"],
    moderate: ["yellow", "orange", "green", "green"],
    high: ["orange", "red", "yellow", "green"],
    extreme: ["red", "red", "orange", "yellow"],
  };
  const picked = levels[severity];

  return [
    {
      id: "z1",
      level: picked[0]!,
      name: "Low-lying north sector",
      note: "Drainage overflow and water logging risk",
      lat: center.lat + d,
      lng: center.lng - d * 0.6,
      radius: 1300,
    },
    {
      id: "z2",
      level: picked[1]!,
      name: "Waterfront / east belt",
      note: "Surge, strong gusts, falling debris",
      lat: center.lat + d * 0.2,
      lng: center.lng + d * 1.2,
      radius: 1500,
    },
    {
      id: "z3",
      level: picked[2]!,
      name: "Dense housing south",
      note: "Power lines down, limited vehicle access",
      lat: center.lat - d * 1.1,
      lng: center.lng + d * 0.2,
      radius: 1200,
    },
    {
      id: "z4",
      level: picked[3]!,
      name: "Inland west / relief belt",
      note: "Secured, shelters and aid operating",
      lat: center.lat - d * 0.3,
      lng: center.lng - d * 1.4,
      radius: 1400,
    },
  ];
}

export function severityFromWeather(windKph: number, rainProbability: number): "low" | "moderate" | "high" | "extreme" {
  if (windKph >= 88) return "extreme";
  if (windKph >= 60 || rainProbability >= 85) return "high";
  if (windKph >= 35 || rainProbability >= 55) return "moderate";
  return "low";
}

export const zoneHex: Record<ZoneLevel, string> = {
  green: "#16a34a",
  yellow: "#eab308",
  orange: "#f97316",
  red: "#dc2626",
};
