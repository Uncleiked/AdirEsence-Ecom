import { z } from "zod";
const code = z.string().regex(/^[A-Za-z0-9_-]{1,100}$/);
const previewId = z.string().regex(/^rate_[A-Za-z0-9_-]{1,95}$/);
const rate = z.object({
  id: z.unknown().optional(),
  rate_id: code.optional(),
  carrier_name: z.string().trim().min(1).max(80),
  carrier_slug: z.string().optional(),
  carrier_reference: z.string().optional(),
  carrier_rate_description: z.string().nullish(),
  amount: z.number().positive(),
  currency: z.literal("NGN"),
  used: z.boolean().optional(),
  cash_on_delivery: z.boolean().optional(),
  dropoff_required: z.boolean().optional(),
  delivery_eta: z.number().positive().nullish(),
  delivery_time: z.string().max(90).nullish(),
  pickup_options: z
    .array(
      z.object({
        type: z.string(),
        amount: z.number().nullish(),
        currency: z.string().nullish(),
      }),
    )
    .nullish(),
  metadata: z
    .object({
      remote_area: z
        .object({
          collection_required: z.boolean().optional(),
          amount: z.number().nullish(),
        })
        .nullish(),
    })
    .nullish(),
  pickup_address: code.optional(),
  delivery_address: code.optional(),
  parcel: code.optional(),
});
export type Offer = {
  service: string;
  carrier: string;
  fee: number;
  description: string;
  transit: string;
  days: number;
  rateId?: string;
  pickup?: "pickup" | "priority_pickup";
  from?: string;
  to?: string;
  parcel?: string;
};
const naira = (n: number) => "₦" + n.toLocaleString("en-NG");
export function offers(data: unknown, requireSavedRate = false): Offer[] {
  if (!Array.isArray(data)) return [];
  const results: Offer[] = [];
  for (const row of data) {
    const v = rate.safeParse(row);
    if (!v.success || v.data.used || v.data.cash_on_delivery) continue;
    const r = v.data;
    // Non-persistent quotes can have only a temporary id. Never use that id for pickup.
    if (!r.rate_id && (requireSavedRate || !previewId.safeParse(r.id).success))
      continue;
    // Never silently sell a drop-off or a pickup which needs a separate scheduling flow.
    const options = r.pickup_options;
    const regular =
      options?.some((o) => o.type === "pickup") && !r.dropoff_required;
    const priority = options?.find(
      (o) =>
        o.type === "priority_pickup" &&
        o.currency === "NGN" &&
        o.amount != null &&
        o.amount >= 0,
    );
    if (!regular && !priority && (options != null || r.dropoff_required))
      continue;
    const pickup = regular
      ? "pickup"
      : priority
        ? "priority_pickup"
        : undefined;
    const extra = pickup === "priority_pickup" ? priority!.amount! : 0;
    const fee = Math.ceil(
      (Math.round(r.amount * 100) + Math.round(extra * 100)) / 100,
    );
    const days = Math.ceil((r.delivery_eta ?? 0) / 1440);
    if (fee > 5000000 || !fee || days > 90 || days === 0) continue;
    const carrier = r.carrier_name;
    const label = r.carrier_rate_description?.trim().slice(0, 80) || "";
    const service = JSON.stringify([
      (r.carrier_reference || r.carrier_slug || carrier).slice(0, 80),
      label,
      pickup || "standard",
    ]);
    if (service.length > 300) continue;
    const remote = r.metadata?.remote_area;
    const description = [
      label,
      extra ? "Includes " + naira(extra) + " pickup" : "Pickup included",
      remote?.collection_required
        ? "Remote fee included" +
          (remote.amount ? " (" + naira(remote.amount) + ")" : "")
        : "",
    ]
      .filter(Boolean)
      .join(" · ");
    results.push({
      service,
      fee,
      carrier,
      description,
      transit: r.delivery_time || days + " day" + (days === 1 ? "" : "s"),
      days,
      rateId: r.rate_id,
      pickup,
      from: r.pickup_address,
      to: r.delivery_address,
      parcel: r.parcel,
    });
  }
  return results.sort(
    (a, b) =>
      a.fee - b.fee || a.days - b.days || a.service.localeCompare(b.service),
  );
}
export type ParcelLine = {
  name: string;
  quantity: number;
  unitPrice: number;
  shippingGrams?: number;
  hsCode?: string;
  fulfilment?: "ready" | "custom";
};
export function parcelItems(lines: ParcelLine[], maxGrams: number) {
  const total = lines.reduce(
    (s, l) => s + l.quantity * (l.shippingGrams ?? 0),
    0,
  );
  if (
    !lines.length ||
    !Number.isSafeInteger(total) ||
    total <= 0 ||
    total > maxGrams ||
    lines.some(
      (l) =>
        !Number.isInteger(l.shippingGrams) ||
        !(l.shippingGrams! > 0) ||
        !Number.isSafeInteger(l.quantity) ||
        l.quantity < 1 ||
        !Number.isFinite(l.unitPrice) ||
        l.unitPrice <= 0,
    )
  )
    return null;
  return lines.map((l) => ({
    name: l.name,
    description: l.name,
    type: "parcel",
    currency: "NGN",
    value: l.unitPrice * l.quantity,
    quantity: l.quantity,
    weight: l.shippingGrams! / 1000,
    ...(l.hsCode ? { hs_code: l.hsCode } : {}),
  }));
}
export const boxSchema = z.object({
  name: z.string().trim().min(2).max(70),
  type: z.enum(["soft-packaging", "box", "envelope"]),
  length: z.number().positive().max(200),
  width: z.number().positive().max(200),
  height: z.number().positive().max(200),
  weight: z.number().positive().max(20),
  size_unit: z.literal("cm"),
  weight_unit: z.literal("kg"),
});
export const phoneNumber = /^\+[1-9]\d{7,14}$/;

// Translate legacy address fields only at the courier boundary. Store fares use
// the original neighbourhood, and Ifako and Ifako-Ijaiye are separate cities.
export function courierAddress<
  T extends { country: string; state: string; city: string; line1: string },
>(address: T): T {
  if (address.country !== "NG") return address;
  if (address.state === "FCT Abuja") return { ...address, state: "Abuja" };
  if (address.state !== "Lagos") return address;
  const city = address.city
    .trim()
    .toLowerCase()
    .replace(/[\s,-]+/g, " ");
  if (!/^(?:lagos )?(?:ifako )?gbagada(?: lagos)?$/.test(city)) return address;
  const addArea = city.includes("ifako") && !/\bifako\b/i.test(address.line1);
  return {
    ...address,
    city: "Gbagada",
    line1: addArea ? address.line1 + ", Ifako-Gbagada" : address.line1,
  };
}

export const profileSchema = z
  .object({
    first_name: z.string().trim().min(1).max(70),
    last_name: z.string().trim().min(1).max(70),
    email: z.string().email().max(254),
    phone: z.string().regex(phoneNumber),
    line1: z.string().trim().min(5).max(180),
    city: z.string().trim().min(2).max(70),
    zip: z
      .string()
      .trim()
      .regex(/^\d{6}$/),
    state: z.literal("Lagos"),
    country: z.literal("NG"),
  })
  .transform(courierAddress);
export const settingsSchema = z.object({
  sender: profileSchema,
  box: boxSchema,
  maxGrams: z.number().positive().int().max(50000),
  packaging: code,
});
export type ShippingSettings = z.infer<typeof settingsSchema>;
