/* eslint-disable @typescript-eslint/no-explicit-any */
import { createServerFn } from "@tanstack/react-start";

export const getAddress = createServerFn({ method: "GET" })
  .inputValidator((data: { lat: number; lng: number }) => data)
  .handler(async ({ data }) => {
    const { gatewayFetch } = await import("./gateway.server");
    try {
      const res = await gatewayFetch<Record<string, any>>(
        `/maps/api/geocode/json?latlng=${data.lat},${data.lng}`,
      );
      const address = res?.["results"]?.[0]?.["formatted_address"] as string | undefined;
      return { address: address ?? null };
    } catch {
      return { address: null };
    }
  });
