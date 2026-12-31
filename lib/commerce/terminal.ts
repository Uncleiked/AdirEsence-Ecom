import "server-only";
import { z } from "zod";
import { writeClient } from "@/sanity/lib/client";
import {
  settingsSchema,
  phoneNumber,
  offers,
  parcelItems,
  type ParcelLine,
} from "./terminal-rates";
import type { Destination, Quote, Rates } from "./delivery";
import type { CheckoutAddress } from "@/lib/validation/checkout";
export function terminalMode() {
  const mode = process.env.TERMINAL_MODE?.trim();
  if (!mode || mode === "off") return "off";
  if (mode === "live" || mode === "sandbox") return mode;
  return "invalid";
}
export function terminalReady() {
  const mode = terminalMode();
  return Boolean(
    process.env.TERMINAL_SECRET_KEY?.trim() &&
    ((mode === "live" &&
      process.env.PAYSTACK_SECRET_KEY?.startsWith("sk_live_")) ||
      (mode === "sandbox" &&
        process.env.PAYSTACK_SECRET_KEY?.startsWith("sk_test_"))),
  );
}
export const profileId = () => "operations.terminal." + terminalMode();
export async function shippingSettings(signal?: AbortSignal) {
  const doc = await writeClient.getDocument<{
    config: unknown;
    hook?: string;
    enabled?: boolean;
  }>(profileId(), { signal });
  if (!doc) return null;
  return {
    rev: doc._rev,
    hook: doc.hook,
    enabled: doc.enabled === true,
    config: settingsSchema.parse(doc.config),
  };
}
// Connecting the account leaves existing store rates active until staff explicitly switch checkout.
export async function courierCheckout(signal?: AbortSignal) {
  const mode = terminalMode();
  if (mode === "off") return false;
  if (mode === "invalid") return true;
  return (await shippingSettings(signal))?.enabled === true;
}
export async function terminal(path: string, body?: unknown): Promise<unknown> {
  const mode = terminalMode();
  if (!terminalReady()) throw Error("Check the courier environment.");
  const base =
    mode === "live"
      ? "https://api.terminal.africa/v1"
      : "https://sandbox.terminal.africa/v1";
  const res = await fetch(base + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + process.env.TERMINAL_SECRET_KEY!.trim(),
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(13000),
  });
  if (!res.ok) throw Error("Courier request failed.");
  return z
    .object({ status: z.literal(true), data: z.unknown() })
    .parse(await res.json()).data;
}
export function contact(a: CheckoutAddress) {
  const [first_name, ...rest] = a.name.trim().split(/\s+/);
  const last_name = rest.join(" ");
  const phone = a.phone.replace(/[()\s.-]/g, "");
  if (!last_name || !phoneNumber.test(phone) || !a.postcode.trim()) return null;
  return {
    first_name,
    last_name,
    phone,
    email: a.email,
    ...(a.line2 ? { line2: a.line2 } : {}),
  };
}
export async function terminalRates(
  address: Destination,
  lines: ParcelLine[],
  booking?: CheckoutAddress,
) {
  const profile = await shippingSettings();
  if (!profile || !terminalReady() || !address.postcode.trim())
    throw Error("Missing courier settings or postcode.");
  const { sender, maxGrams, packaging } = profile.config;
  const items = parcelItems(lines, maxGrams);
  if (!items) return [];
  const receiver = booking ? contact(booking) : undefined;
  if (booking && !receiver) throw Error("Check recipient details.");
  const data = await terminal("/rates/shipment/quotes", {
    currency: "NGN",
    cash_on_delivery: false,
    persist_data: !!booking,
    pickup_address: sender,
    delivery_address: {
      country: address.country,
      state: address.state,
      city: address.city,
      line1: address.line1,
      zip: address.postcode,
      ...receiver,
    },
    parcel: {
      packaging,
      weight_unit: "kg",
      description: "Clothing and accessories",
      items,
    },
  });
  return offers(data);
}
export async function carrierQuote(
  address: Destination,
  config: Rates,
  lines: ParcelLine[],
): Promise<{ quote: Quote; error?: never } | { error: string; quote?: never }> {
  const mode = terminalMode();
  if (!terminalReady())
    return {
      error: "Courier setup is incomplete. Contact the store for delivery.",
    };
  if (!address.postcode.trim())
    return { error: "Add the delivery postcode for a courier quote." };
  if (!parcelItems(lines, 50000))
    return {
      error: "This bag needs a parcel weight check. Contact us before paying.",
    };
  try {
    const offer = (await terminalRates(address, lines))[0];
    if (!offer)
      return {
        error:
          "No pickup rate for this parcel and address. Check the postcode or contact us for help.",
      };
    const { service, fee, carrier, description, transit, days } = offer;
    return {
      quote: {
        service,
        carrier,
        fee,
        method:
          carrier +
          " · Terminal Africa" +
          (mode === "sandbox" ? " · test" : ""),
        calculation: description,
        transit,
        days,
        readyDays: config.readyDays,
        customMin: config.customMin,
        customMax: config.customMax,
        tailored: lines.some((l) => l.fulfilment === "custom"),
      },
    };
  } catch {
    return {
      error:
        "Courier rates are unavailable. Retry or contact us before paying.",
    };
  }
}
