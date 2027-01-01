import "server-only";
import { z } from "zod";
import { FormInputError } from "./action-feedback";
import { countries, stateCodes, validateDestination } from "./delivery";
import type { CheckoutAddress } from "@/lib/validation/checkout";

const pickup = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  phone: z
    .string()
    .trim()
    .regex(/^\+[1-9]\d{7,14}$/),
  address: z.string().trim().min(12).max(400),
});

function configuration() {
  const key = process.env.SHIPBUBBLE_API_KEY?.trim();
  const pay = process.env.PAYSTACK_SECRET_KEY;
  const mode =
    key?.startsWith("sb_sandbox") && pay?.startsWith("sk_test_")
      ? "sandbox"
      : key?.startsWith("sb_prod") && pay?.startsWith("sk_live_")
        ? "live"
        : undefined;
  const sender = pickup.safeParse({
    name: process.env.SHIPBUBBLE_PICKUP_NAME,
    email: process.env.SHIPBUBBLE_PICKUP_EMAIL,
    phone: process.env.SHIPBUBBLE_PICKUP_PHONE,
    address: process.env.SHIPBUBBLE_PICKUP_ADDRESS,
  });
  return { key, mode, sender: sender.data };
}

export function shipbubbleStatus() {
  const { key, mode, sender } = configuration();
  if (!key) return "off";
  if (!mode) return "mismatch";
  if (!sender) return "pickup missing";
  return mode;
}

export function pickupWindow(now = Date.now()) {
  // Shipbubble processes requests after 6 pm Lagos time on the next day.
  const local = new Date(now + 3600000);
  const day = (n: number) =>
    new Date(local.getTime() + 86400000 * n).toISOString().slice(0, 10);
  return { min: day(local.getUTCHours() >= 18 ? 1 : 0), max: day(7) };
}
const measure = z.number().positive().max(300);
export const parcelSchema = z.object({
  kg: z.number().min(0.01).max(100),
  length: measure,
  width: measure,
  height: measure,
  date: z.iso.date(),
});
export type PackedParcel = z.infer<typeof parcelSchema>;
const response = z.object({ status: z.literal("success"), data: z.unknown() });
async function request(path: string, payload: object) {
  const { key, mode } = configuration();
  if (!key || !mode)
    throw new FormInputError(
      "Match Shipbubble and Paystack test or live keys in server settings.",
    );
  const res = await fetch("https://api.shipbubble.com/v1/shipping/" + path, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12000),
    body: JSON.stringify(payload),
  });
  if (res.status === 401 || res.status === 403)
    throw new FormInputError(
      "Check your Shipbubble key and API access in the Shipbubble dashboard.",
    );
  if (res.status === 429)
    throw new FormInputError(
      "Shipbubble is busy. Wait a minute before retrying.",
    );
  const result = response.safeParse(await res.json().catch(() => null));
  if (!res.ok || !result.success)
    throw new FormInputError(
      path === "address/validate"
        ? "Shipbubble couldn't validate an address. Check both addresses and international phone numbers."
        : "Shipbubble couldn't return this request. Check the parcel, date and route in its dashboard.",
    );
  return result.data.data;
}
const addressResult = z.object({
  address_code: z.coerce.number().int().positive().safe(),
  country_code: z.string(),
  state_code: z.string().nullish(),
  formatted_address: z.string().trim().min(1).max(500),
});
async function validate(
  person: z.infer<typeof pickup>,
  country: string,
  state?: string,
) {
  const value = addressResult.parse(await request("address/validate", person));
  if (
    value.country_code !== country ||
    (state && value.state_code && value.state_code !== state)
  )
    throw new FormInputError(
      "Shipbubble matched a different country or state. Correct the address before quoting.",
    );
  return value;
}

const code = z
  .union([z.string().trim().min(1).max(150), z.number().int()])
  .transform(String);
const money = z
  .union([
    z.number(),
    z
      .string()
      .trim()
      .regex(/^\d+(?:\.\d+)?$/),
  ])
  .transform(Number)
  .pipe(z.number().positive().max(5000000));
const courier = z.object({
  courier_id: code,
  courier_name: z.string().trim().min(1).max(80),
  service_code: code,
  service_type: z.literal("pickup"),
  currency: z.literal("NGN"),
  total: money,
  rate_card_currency: z.literal("NGN").nullish(),
  rate_card_amount: money.nullish(),
  delivery_eta: z.string().trim().max(110).nullish(),
  pickup_eta: z.string().trim().max(110).nullish(),
});
const rates = z.object({
  request_token: z.string().trim().min(1).max(500),
  couriers: z.array(z.unknown()),
});

export async function shipbubbleRates(
  order: {
    address: CheckoutAddress;
    items: {
      productName: string;
      quantity: number;
      priceAtPurchase: number;
      shippingGrams?: number;
    }[];
  },
  parcel: PackedParcel,
) {
  const { sender, mode } = configuration();
  if (!sender || !mode)
    throw new FormInputError(
      "Complete Shipbubble setup in Delivery & payments.",
    );
  const { kg, length, width, height, date } = parcelSchema.parse(parcel);
  const { min, max } = pickupWindow();
  if (date < min || date > max)
    throw new FormInputError(
      "Choose a pickup date between " + min + " and " + max + " (Lagos).",
    );
  const a = order.address;
  const country = countries.find((c) => c.code === a.country);
  if (!country || validateDestination(a))
    throw new FormInputError("Check this order’s delivery address.");
  const recipient = pickup.parse({
    name: a.name,
    phone: a.phone.replace(/[()\s.-]/g, ""),
    email: a.email,
    address: [a.line1, a.line2, a.city, a.state, a.postcode, country.name]
      .filter(Boolean)
      .join(", "),
  });
  const [from, to] = await Promise.all([
    validate(sender, "NG", "LA"),
    validate(
      recipient,
      a.country,
      a.country === "NG" ? stateCodes[a.state] : undefined,
    ),
  ]);
  const weight = (i: (typeof order.items)[number]) => i.shippingGrams || 500;
  const sum = order.items.reduce((s, i) => s + weight(i) * i.quantity, 0);
  if (
    !sum ||
    order.items.some(
      (i) => !(i.priceAtPurchase > 0 && i.quantity > 0 && i.productName),
    )
  )
    throw new FormInputError("Check the paid items before requesting rates.");
  const result = rates.parse(
    await request("fetch_rates", {
      sender_address_code: from.address_code,
      // The provider spells this field "reciever" in the rates API.
      reciever_address_code: to.address_code,
      pickup_date: date,
      category_id: 98246239,
      service_type: "pickup",
      package_dimension: { length, width, height },
      package_items: order.items.map((i) => ({
        name: i.productName,
        description: i.productName,
        quantity: String(i.quantity),
        unit_amount: String(i.priceAtPurchase),
        unit_weight: String(Math.ceil(((kg * weight(i)) / sum) * 1000) / 1000),
      })),
    }),
  );
  const offers = result.couriers
    .flatMap((raw) => {
      const rate = courier.safeParse(raw);
      if (!rate.success) return [];
      const r = rate.data;
      return [
        {
          courierId: r.courier_id,
          serviceCode: r.service_code,
          carrier: r.courier_name,
          eta: r.delivery_eta || "",
          pickup: r.pickup_eta || "",
          cost: r.total,
          fee: Math.ceil(Math.max(r.total, r.rate_card_amount ?? 0)),
        },
      ];
    })
    .sort((a, b) => a.fee - b.fee);
  if (!offers.length)
    throw new FormInputError(
      "No NGN pickup service for this route. Check the address or get a manual quote.",
    );
  return {
    mode,
    token: result.request_token,
    from: from.formatted_address,
    to: to.formatted_address,
    offers: offers.slice(0, 30),
  };
}

export async function shipbubbleLabel(
  token: string,
  courierId: string,
  serviceCode: string,
) {
  const data = await request("labels", {
    request_token: token,
    courier_id: courierId,
    service_code: serviceCode,
  });
  const label = z
    .object({
      order_id: z.string().regex(/^[A-Za-z0-9_-]{1,100}$/),
      tracking_url: z.string().max(600).nullish(),
      payment: z
        .object({
          shipping_fee: money,
          currency: z.literal("NGN"),
          status: z.string(),
        })
        .nullish(),
    })
    .parse(data);
  const url = URL.canParse(label.tracking_url || "")
    ? new URL(label.tracking_url!)
    : undefined;
  return {
    code: label.order_id,
    cost: label.payment?.shipping_fee,
    confirmed: label.payment?.status === "completed",
    url:
      url &&
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      (url.hostname === "shipbubble.com" ||
        url.hostname.endsWith(".shipbubble.com"))
        ? url.href
        : null,
  };
}
