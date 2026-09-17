/* eslint-disable @typescript-eslint/no-explicit-any */
import { createServerFn } from "@tanstack/react-start";

export type Facility = {
  id: string;
  name: string;
  kind: "hospital" | "camp";
  address: string;
  lat: number;
  lng: number;
  open: boolean | null;
};

export type RouteResult = {
  polyline: { lat: number; lng: number }[];
  distanceMeters: number;
  durationMinutes: number;
  steps: string[];
};

type Coords = { lat: number; lng: number };
const coords = (input: Coords): Coords => ({ lat: Number(input.lat), lng: Number(input.lng) });

export const getNearbyFacilities = createServerFn({ method: "GET" })
  .inputValidator(coords)
  .handler(async ({ data }): Promise<Facility[]> => {
    const { gatewayFetch } = await import("./gateway.server");
    const circle = { center: { latitude: data.lat, longitude: data.lng }, radius: 8000 };
    const mask = "places.id,places.displayName,places.formattedAddress,places.location,places.currentOpeningHours.openNow";

    const [hospitals, camps] = await Promise.all([
      gatewayFetch<Record<string, any>>("/places/v1/places:searchNearby", {
        method: "POST",
        headers: { "X-Goog-FieldMask": mask },
        body: {
          includedTypes: ["hospital"],
          maxResultCount: 12,
          locationRestriction: { circle },
        },
      }).catch(() => ({ places: [] })),
      gatewayFetch<Record<string, any>>("/places/v1/places:searchText", {
        method: "POST",
        headers: { "X-Goog-FieldMask": mask },
        body: {
          textQuery: "emergency relief camp or shelter or community hall",
          pageSize: 10,
          locationBias: { circle },
        },
      }).catch(() => ({ places: [] })),
    ]);

    const map = (list: any[], kind: Facility["kind"]): Facility[] =>
      (list ?? []).map((p) => ({
        id: String(p?.id ?? crypto.randomUUID()),
        name: String(p?.displayName?.text ?? "Unnamed"),
        kind,
        address: String(p?.formattedAddress ?? ""),
        lat: Number(p?.location?.latitude ?? 0),
        lng: Number(p?.location?.longitude ?? 0),
        open: typeof p?.currentOpeningHours?.openNow === "boolean" ? p.currentOpeningHours.openNow : null,
      }));

    return [...map(hospitals?.["places"] ?? [], "hospital"), ...map(camps?.["places"] ?? [], "camp")].filter(
      (f) => f.lat !== 0 && f.lng !== 0,
    );
  });

export const getRouteTo = createServerFn({ method: "POST" })
  .inputValidator((input: { origin: Coords; destination: Coords }) => ({
    origin: coords(input.origin),
    destination: coords(input.destination),
  }))
  .handler(async ({ data }): Promise<RouteResult> => {
    const { gatewayFetch } = await import("./gateway.server");
    const result = await gatewayFetch<Record<string, any>>("/routes/directions/v2:computeRoutes", {
      method: "POST",
      headers: {
        "X-Goog-FieldMask":
          "routes.polyline.encodedPolyline,routes.distanceMeters,routes.duration,routes.legs.steps.navigationInstruction",
      },
      body: {
        origin: { location: { latLng: { latitude: data.origin.lat, longitude: data.origin.lng } } },
        destination: { location: { latLng: { latitude: data.destination.lat, longitude: data.destination.lng } } },
        travelMode: "DRIVE",
        routingPreference: "TRAFFIC_UNAWARE",
      },
    });

    const route = result?.["routes"]?.[0];
    const { decodePolyline } = await import("./geo");
    const steps: string[] = (route?.legs?.[0]?.steps ?? [])
      .map((s: any) => s?.navigationInstruction?.instructions)
      .filter(Boolean)
      .slice(0, 12);

    return {
      polyline: route?.polyline?.encodedPolyline ? decodePolyline(route.polyline.encodedPolyline) : [],
      distanceMeters: Number(route?.distanceMeters ?? 0),
      durationMinutes: Math.round(Number(String(route?.duration ?? "0s").replace("s", "")) / 60),
      steps,
    };
  });
