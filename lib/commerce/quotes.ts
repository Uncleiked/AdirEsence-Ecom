import "server-only";
import { atDispatch } from "./delivery-mode";
import { carrierQuote, courierCheckout } from "./terminal";
import type { ParcelLine } from "./terminal-rates";
import { writeClient } from "@/sanity/lib/client";
import {
  calculateQuote,
  defaults,
  rateSchema,
  validateDestination,
  type Destination,
  type Quote,
} from "./delivery";
export const rateId = "operations.delivery";
export async function getRates(signal?: AbortSignal) {
  const doc = await writeClient.getDocument<{ config: unknown }>(rateId, {
    signal,
  });
  if (doc) return { rev: doc._rev, config: rateSchema.parse(doc.config) };
  const saved = await writeClient.fetch<{
    shippingRestOfNigeria?: number;
    shippingAfrica?: number;
  } | null>(
    '*[_type=="siteSettings"]|order(_updatedAt desc)[0]{shippingRestOfNigeria,shippingAfrica}',
    {},
    { cache: "no-store", signal },
  );
  return {
    rev: "",
    config: rateSchema.parse({
      ...defaults,
      rates: [
        { zone: "NG", fee: saved?.shippingRestOfNigeria ?? 1000, days: 0 },
        { zone: "Africa", fee: saved?.shippingAfrica ?? 2000, days: 0 },
      ],
    }),
  };
}
async function drivingDistance(origin: string, d: Destination) {
  const key = process.env.GOOGLE_ROUTES_API_KEY;
  if (!key || d.country !== "NG" || d.state !== "Lagos") return;
  try {
    const response = await fetch(
      "https://routes.googleapis.com/directions/v2:computeRoutes",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": key,
          "X-Goog-FieldMask": "routes.distanceMeters",
        },
        body: JSON.stringify({
          origin: { address: origin },
          destination: {
            address: [d.line1, d.city, d.state, d.postcode, "Nigeria"]
              .filter(Boolean)
              .join(", "),
          },
          travelMode: "DRIVE",
          routingPreference: "TRAFFIC_UNAWARE",
          regionCode: "NG",
        }),
        signal: AbortSignal.timeout(4500),
        cache: "no-store",
      },
    );
    if (!response.ok) return;
    const metres = (await response.json()).routes?.[0]?.distanceMeters;
    if (typeof metres === "number") return metres / 1000;
  } catch {
    /* Provider unavailable. Fall back to labelled neighbourhood estimates. */
  }
}
export async function quoteDestination(
  destination: Destination,
  lines: ParcelLine[] = [],
): Promise<{ quote: Quote; error?: never } | { error: string; quote?: never }> {
  const error = validateDestination(destination);
  if (error) return { error };
  const { config } = await getRates();
  if (atDispatch()) {
    // Only show a planning estimate for a known Lagos area. Never invoice a fallback fare.
    const estimate =
      destination.country === "NG" && destination.state === "Lagos"
        ? calculateQuote(destination, config)?.fee
        : undefined;
    return {
      quote: {
        atDispatch: true,
        service: "dispatch-v1",
        fee: 0,
        days: 0,
        estimate,
        method: "Choose delivery when your order is ready",
        calculation:
          "We’ll notify you in My orders when packed. Review our courier quote and pay through Paystack, or book and pay your own rider.",
        tailored: lines.some((l) => l.fulfilment === "custom"),
        readyDays: config.readyDays,
        customMin: config.customMin,
        customMax: config.customMax,
      },
    };
  }
  if (await courierCheckout()) return carrierQuote(destination, config, lines);
  const quote = calculateQuote(
    destination,
    config,
    await drivingDistance(config.origin, destination),
  );
  if (!quote)
    return {
      error:
        destination.country === "NG" && destination.state === "Lagos"
          ? "Select your exact neighbourhood from the list or contact us for a confirmed fare before paying."
          : "Delivery to this destination needs a confirmed rate. Contact us with your city before paying.",
    };
  return {
    quote: { ...quote, tailored: lines.some((l) => l.fulfilment === "custom") },
  };
}
