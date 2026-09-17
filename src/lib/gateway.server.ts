const GATEWAY_URL = "https://connector-gateway.lovable.dev/google_maps";

export async function gatewayFetch<T>(
  path: string,
  init?: { method?: string; body?: unknown; headers?: Record<string, string> },
): Promise<T> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const mapsKey = process.env["GOOGLE_MAPS_API_KEY"];
  if (!lovableKey || !mapsKey) {
    throw new Error("Live map and weather service is not configured yet.");
  }

  const response = await fetch(`${GATEWAY_URL}${path}`, {
    method: init?.method ?? "GET",
    headers: {
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": mapsKey,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    ...(init?.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  });

  if (!response.ok) {
    const text = await response.text();
    console.error(`Google Maps gateway failed [${response.status}]: ${text}`);
    throw new Error(`Live data request failed (${response.status}).`);
  }

  return (await response.json()) as T;
}
