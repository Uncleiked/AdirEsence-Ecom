import "server-only";
import { z } from "zod";
import { writeClient } from "@/sanity/lib/client";
import {
  settingsSchema,
  phoneNumber,
  offers,
  courierAddress,
  parcelItems,
  type ParcelLine,
} from "./terminal-rates";
import {
  stateCodes,
  type Destination,
  type Quote,
  type Rates,
} from "./delivery";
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
class CourierQuoteError extends Error {}

// Return specific instructions without forwarding contact details or provider diagnostics.
function quoteError(status: number, payload: unknown) {
  const result = z.object({ message: z.string() }).safeParse(payload);
  const message = result.success ? result.data.message : "";
  if (status === 401 || status === 403)
    return "The store needs to check its courier connection. Contact us before paying.";
  if (status === 429)
    return "The courier is busy. Wait a minute before requesting another quote.";
  if (/^pickup address\b/i.test(message))
    return "The courier couldn’t verify the store’s pickup address. Contact us so we can correct it.";
  if (/^delivery address\b/i.test(message)) {
    if (/invalid city/i.test(message))
      return "The courier doesn’t recognise this delivery city. Check the state and city, and put your neighbourhood in the street address.";
    return "The courier couldn’t verify your address. Check the street, city, state and postcode.";
  }
  return "The courier couldn’t return a rate. Retry or contact us before paying.";
}

const quotePath = "/rates/shipment/quotes";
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
    // Only the public city names are reusable. Rates and shipments must always be fresh.
    ...(!body && path.startsWith("/cities?")
      ? { next: { revalidate: 86400 } }
      : { cache: "no-store" as const }),
    signal: AbortSignal.timeout(13000),
  });
  const payload: unknown = await res.json().catch(() => null);
  if (
    path === quotePath &&
    (!res.ok ||
      !z.object({ status: z.literal(true) }).safeParse(payload).success)
  )
    throw new CourierQuoteError(quoteError(res.status, payload));
  if (!res.ok) throw Error("Courier request failed.");
  return z.object({ status: z.literal(true), data: z.unknown() }).parse(payload)
    .data;
}

export async function terminalCities(state: string) {
  if (!Object.hasOwn(stateCodes, state)) throw Error("Unknown state.");
  const code = stateCodes[state];
  const data = await terminal("/cities?country_code=NG&state_code=" + code);
  const cities = z
    .array(
      z.object({
        name: z.string().trim().min(1).max(100),
        countryCode: z.literal("NG").optional(),
        stateCode: z.literal(code).optional(),
      }),
    )
    .min(1)
    .parse(data);
  return [...new Set(cities.map((city) => city.name))].sort((a, b) =>
    a.localeCompare(b, "en"),
  );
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
  if (!items)
    throw new CourierQuoteError(
      "This bag exceeds the store’s parcel limit or needs a weight check. Contact us before paying.",
    );
  const receiver = booking ? contact(booking) : undefined;
  if (booking && !receiver) throw Error("Check recipient details.");
  const delivery = courierAddress(address);
  const data = await terminal(quotePath, {
    currency: "NGN",
    cash_on_delivery: false,
    persist_data: !!booking,
    pickup_address: sender,
    delivery_address: {
      country: delivery.country,
      state: delivery.state,
      city: delivery.city,
      line1: delivery.line1,
      zip: delivery.postcode,
      ...receiver,
    },
    parcel: {
      packaging,
      weight_unit: "kg",
      description: "Clothing and accessories",
      items,
    },
  });
  return offers(data, !!booking);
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
  if (address.country === "NG" && !/^\d{6}$/.test(address.postcode))
    return { error: "Enter the six-digit postcode for your delivery address." };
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
  } catch (error) {
    if (error instanceof CourierQuoteError) return { error: error.message };
    return {
      error:
        "We couldn’t reach the courier. Check your connection and retry, or contact us before paying.",
    };
  }
}
