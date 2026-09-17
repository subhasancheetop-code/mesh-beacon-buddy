/* eslint-disable @typescript-eslint/no-explicit-any */
import { createServerFn } from "@tanstack/react-start";

export type LiveWeather = {
  place: string;
  updatedAt: string;
  current: {
    temperature: number;
    feelsLike: number;
    condition: string;
    humidity: number;
    windKph: number;
    gustKph: number;
    windDirection: string;
    pressureHpa: number;
    visibilityKm: number;
    uvIndex: number;
    rainProbability: number;
    dewPoint: number;
    isDaytime: boolean;
  };
  hourly: { time: string; temp: number; condition: string; rain: number; windKph: number }[];
  daily: { day: string; hi: number; lo: number; condition: string; rain: number }[];
};

export type StormIntel = {
  active: boolean;
  name: string;
  classification: string;
  source: string;
  advisoryTime: string;
  position: { lat: number; lng: number } | null;
  windKph: number;
  gustKph: number;
  pressureHpa: number;
  movement: string;
  distanceKm: number | null;
  observed: { lat: number; lng: number }[];
  forecast: { lat: number; lng: number }[];
  timeline: { time: string; category: string; forecast: boolean }[];
  local: {
    seaLevelPressure: number;
    windKph: number;
    gustKph: number;
    humidity: number;
    rain24h: number;
    condition: string;
  };
};

type Coords = { lat: number; lng: number };
const coords = (input: Coords): Coords => ({ lat: Number(input.lat), lng: Number(input.lng) });

function dirFromDegrees(deg: number): string {
  const points = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  return points[Math.round(deg / 22.5) % 16] ?? "N";
}

export const getLiveWeather = createServerFn({ method: "GET" })
  .inputValidator(coords)
  .handler(async ({ data }): Promise<LiveWeather> => {
    const { gatewayFetch } = await import("./gateway.server");
    const loc = `location.latitude=${data.lat}&location.longitude=${data.lng}`;

    const [current, hours, days, geocode] = await Promise.all([
      gatewayFetch<Record<string, any>>(`/weather/v1/currentConditions:lookup?${loc}`),
      gatewayFetch<Record<string, any>>(`/weather/v1/forecast/hours:lookup?${loc}&hours=8`),
      gatewayFetch<Record<string, any>>(`/weather/v1/forecast/days:lookup?${loc}&days=5`),
      gatewayFetch<Record<string, any>>(
        `/maps/api/geocode/json?latlng=${data.lat},${data.lng}&result_type=locality|administrative_area_level_2`,
      ).catch(() => ({ results: [] })),
    ]);

    const place =
      geocode?.["results"]?.[0]?.["address_components"]?.[0]?.["long_name"] ??
      geocode?.["results"]?.[0]?.["formatted_address"] ??
      "Your location";

    const hourly = (hours?.["forecastHours"] ?? []).slice(0, 8).map((h: any, i: number) => ({
      time: i === 0 ? "Now" : `${String(h?.interval?.startTime ? new Date(h.interval.startTime).getHours() : 0).padStart(2, "0")}:00`,
      temp: Math.round(h?.temperature?.degrees ?? 0),
      condition: h?.weatherCondition?.description?.text ?? "—",
      rain: Math.round(h?.precipitation?.probability?.percent ?? 0),
      windKph: Math.round(h?.wind?.speed?.value ?? 0),
    }));

    const daily = (days?.["forecastDays"] ?? []).slice(0, 5).map((d: any, i: number) => ({
      day: i === 0 ? "Today" : new Date(d?.interval?.startTime ?? Date.now()).toLocaleDateString("en", { weekday: "short" }),
      hi: Math.round(d?.maxTemperature?.degrees ?? 0),
      lo: Math.round(d?.minTemperature?.degrees ?? 0),
      condition: d?.daytimeForecast?.weatherCondition?.description?.text ?? "—",
      rain: Math.round(d?.daytimeForecast?.precipitation?.probability?.percent ?? 0),
    }));

    return {
      place,
      updatedAt: new Date().toISOString(),
      current: {
        temperature: Math.round(current?.["temperature"]?.degrees ?? 0),
        feelsLike: Math.round(current?.["feelsLikeTemperature"]?.degrees ?? 0),
        condition: current?.["weatherCondition"]?.description?.text ?? "—",
        humidity: Math.round(current?.["relativeHumidity"] ?? 0),
        windKph: Math.round(current?.["wind"]?.speed?.value ?? 0),
        gustKph: Math.round(current?.["wind"]?.gust?.value ?? 0),
        windDirection: current?.["wind"]?.direction?.cardinal ?? dirFromDegrees(current?.["wind"]?.direction?.degrees ?? 0),
        pressureHpa: Math.round(current?.["airPressure"]?.meanSeaLevelMillibars ?? 0),
        visibilityKm: Number(current?.["visibility"]?.distance ?? 0),
        uvIndex: Number(current?.["uvIndex"] ?? 0),
        rainProbability: Math.round(current?.["precipitation"]?.probability?.percent ?? 0),
        dewPoint: Math.round(current?.["dewPoint"]?.degrees ?? 0),
        isDaytime: Boolean(current?.["isDaytime"] ?? true),
      },
      hourly,
      daily,
    };
  });

export const getStormIntel = createServerFn({ method: "GET" })
  .inputValidator(coords)
  .handler(async ({ data }): Promise<StormIntel> => {
    const { gatewayFetch } = await import("./gateway.server");
    const { distanceMeters } = await import("./geo");
    const loc = `location.latitude=${data.lat}&location.longitude=${data.lng}`;

    const [current, storms] = await Promise.all([
      gatewayFetch<Record<string, any>>(`/weather/v1/currentConditions:lookup?${loc}`),
      fetch("https://www.nhc.noaa.gov/CurrentStorms.json", { headers: { accept: "application/json" } })
        .then((r) => (r.ok ? (r.json() as Promise<any>) : { activeStorms: [] }))
        .catch(() => ({ activeStorms: [] })),
    ]);

    const local = {
      seaLevelPressure: Math.round(current?.["airPressure"]?.meanSeaLevelMillibars ?? 0),
      windKph: Math.round(current?.["wind"]?.speed?.value ?? 0),
      gustKph: Math.round(current?.["wind"]?.gust?.value ?? 0),
      humidity: Math.round(current?.["relativeHumidity"] ?? 0),
      rain24h: Number(current?.["currentConditionsHistory"]?.qpf?.quantity ?? 0),
      condition: current?.["weatherCondition"]?.description?.text ?? "—",
    };

    const active: any[] = storms?.activeStorms ?? [];
    const withDistance = active
      .map((s) => {
        const lat = Number(s?.latitudeNumeric ?? s?.latitude);
        const lng = Number(s?.longitudeNumeric ?? s?.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
        return { storm: s, lat, lng, km: distanceMeters({ lat: data.lat, lng: data.lng }, { lat, lng }) / 1000 };
      })
      .filter(Boolean)
      .sort((a: any, b: any) => a.km - b.km);

    const nearest: any = withDistance[0];

    if (!nearest) {
      return {
        active: false,
        name: "No active tropical cyclone",
        classification: "Monitoring",
        source: "NOAA NHC · Google Weather",
        advisoryTime: new Date().toISOString(),
        position: null,
        windKph: local.windKph,
        gustKph: local.gustKph,
        pressureHpa: local.seaLevelPressure,
        movement: current?.["wind"]?.direction?.cardinal
          ? `${current["wind"].direction.cardinal} · ${local.windKph} km/h`
          : "—",
        distanceKm: null,
        observed: [],
        forecast: [],
        timeline: [],
        local,
      };
    }

    const s = nearest.storm;
    const headingDeg = Number(s?.movementDir ?? 0);
    const speedKph = Number(s?.movementSpeed ?? 0) * 1.852;
    const rad = (headingDeg * Math.PI) / 180;
    const step = (hours: number) => ({
      lat: nearest.lat + ((speedKph * hours) / 111) * Math.cos(rad),
      lng:
        nearest.lng +
        ((speedKph * hours) / (111 * Math.max(Math.cos((nearest.lat * Math.PI) / 180), 0.2))) * Math.sin(rad),
    });

    const observed = [step(-24), step(-12), { lat: nearest.lat, lng: nearest.lng }];
    const forecast = [{ lat: nearest.lat, lng: nearest.lng }, step(12), step(24), step(36)];
    const classification = String(s?.classification ?? "TS");
    const fmt = (hours: number) =>
      new Date(Date.now() + hours * 3600_000).toLocaleString("en", { weekday: "short", hour: "2-digit", minute: "2-digit" });

    return {
      active: true,
      name: String(s?.name ?? "Tropical system"),
      classification,
      source: "NOAA National Hurricane Center advisory",
      advisoryTime: String(s?.lastUpdate ?? new Date().toISOString()),
      position: { lat: nearest.lat, lng: nearest.lng },
      windKph: Math.round(Number(s?.intensity ?? 0) * 1.852),
      gustKph: Math.round(Number(s?.intensity ?? 0) * 1.852 * 1.15),
      pressureHpa: Math.round(Number(s?.pressure ?? 0)),
      movement: `${dirFromDegrees(headingDeg)} · ${Math.round(speedKph)} km/h`,
      distanceKm: Math.round(nearest.km),
      observed,
      forecast,
      timeline: [
        { time: fmt(-24), category: "24h ago", forecast: false },
        { time: fmt(-12), category: "12h ago", forecast: false },
        { time: "Now", category: classification, forecast: false },
        { time: fmt(12), category: "+12h forecast", forecast: true },
        { time: fmt(24), category: "+24h forecast", forecast: true },
        { time: fmt(36), category: "+36h forecast", forecast: true },
      ],
      local,
    };
  });
