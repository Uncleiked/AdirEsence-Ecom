"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { writeClient } from "@/sanity/lib/client";
import { requireAdminAccess } from "@/sanity/lib/auth";
import {
  profileId,
  terminalMode,
  terminalReady,
  terminal,
  terminalCities,
  terminalRates,
  shippingSettings,
  contact,
} from "@/lib/commerce/terminal";
import {
  profileSchema,
  boxSchema,
  type Offer,
} from "@/lib/commerce/terminal-rates";
import {
  syncShipment,
  refreshShipment,
  type ShipmentOrder,
} from "@/lib/commerce/terminal-sync";
import { checkoutAddressSchema } from "@/lib/validation/checkout";
import { validateDestination } from "@/lib/commerce/delivery";
import { takeRateLimit } from "@/lib/security/rate-limit";
const failure = (message: string) => ({ ok: false as const, message });
const providerId = z.string().regex(/^[A-Za-z0-9_-]{1,100}$/);
async function access() {
  const admin = await requireAdminAccess();
  if (
    !takeRateLimit({
      key: "shipping-" + admin.userId,
      limit: 24,
      windowMs: 60000,
    }).allowed
  )
    throw Error("Please wait a minute.");
  if (!terminalReady()) throw Error("Check Terminal and Paystack modes.");
}
export async function saveShippingProfile(form: FormData) {
  await access();
  const input = Object.fromEntries(form);
  const sender = profileSchema.safeParse({
    ...input,
    country: "NG",
    state: "Lagos",
  });
  const box = boxSchema.safeParse({
    ...input,
    size_unit: "cm",
    weight_unit: "kg",
    length: Number(input.length),
    width: Number(input.width),
    height: Number(input.height),
    weight: Number(input.weight),
  });
  const maxGrams = z.coerce
    .number()
    .int()
    .min(1)
    .max(50000)
    .safeParse(input.maxGrams);
  if (!sender.success)
    return failure(
      "Check the contact, full street address, phone with +234 and six-digit postcode.",
    );
  if (!box.success || !maxGrams.success)
    return failure("Check your dimensions, weight and parcel limits.");
  const current = await shippingSettings();
  if (input.rev !== (current?.rev || ""))
    return failure("Reload to see the current setup before saving.");
  const issue = await pickupCityIssue(sender.data.city);
  if (issue) return failure(issue);
  try {
    const same =
      current &&
      JSON.stringify(current.config.box) === JSON.stringify(box.data);
    const packaging = same
      ? current.config.packaging
      : z
          .object({ packaging_id: providerId })
          .parse(await terminal("/packaging", box.data)).packaging_id;
    const config = {
      sender: sender.data,
      box: box.data,
      packaging,
      maxGrams: maxGrams.data,
    };
    if (current)
      await writeClient
        .patch(profileId())
        .ifRevisionId(current.rev)
        .set({ config })
        .commit({ visibility: "sync" });
    else
      await writeClient.create({
        _id: profileId(),
        _type: "storeOperations",
        config,
      });
    revalidatePath("/admin/delivery");
    return { ok: true, message: "Pickup settings saved." };
  } catch {
    return failure(
      "Could not save this profile. Check your API access, package and connection, then reload.",
    );
  }
}
async function pickupCityIssue(city: string) {
  try {
    if (!(await terminalCities("Lagos")).includes(city))
      return "Select a listed pickup city in Collection and packaging. Put the neighbourhood in the street address.";
  } catch {
    return "Couldn’t verify the pickup city with Terminal Africa. Check your courier credentials and retry.";
  }
}
export async function setCourierCheckout(rev: string, enabled: boolean) {
  await access();
  const profile = await shippingSettings();
  if (!profile || profile.rev !== rev || typeof enabled !== "boolean")
    return failure("Reload to check your collection profile.");
  if (enabled) {
    const issue = await pickupCityIssue(profile.config.sender.city);
    if (issue) return failure(issue);
  }
  await writeClient
    .patch(profileId())
    .ifRevisionId(rev)
    .set({ enabled })
    .commit({ visibility: "sync" });
  revalidatePath("/admin/delivery");
  revalidatePath("/shop/checkout");
  return {
    ok: true,
    message: enabled ? "Courier quotes are active." : "Store rates are active.",
  };
}
export async function connectShippingUpdates(rev: string) {
  await access();
  const profile = await shippingSettings();
  if (!profile || profile.rev !== rev || profile.hook)
    return failure("Reload to check your existing webhook.");
  const base = process.env.NEXT_PUBLIC_BASE_URL;
  if (!base || !/^https:\/\//.test(base))
    return failure(
      "Set NEXT_PUBLIC_BASE_URL to this store’s public HTTPS address first.",
    );
  try {
    const url = new URL("/webhook/terminal", base).href;
    const data = await terminal("/webhooks", {
      active: true,
      live: terminalMode() === "live",
      url,
      name: "Adire Essence delivery",
      events: [
        "shipment.created",
        "shipment.updated",
        "shipment.in-transit",
        "shipment.delivered",
        "shipment.cancelled",
        "shipment.returned",
        "shipment.tracking_updated",
        "shipment.awaiting-clearance",
      ],
    });
    const hook = z.object({ webhook_id: providerId }).parse(data).webhook_id;
    await writeClient
      .patch(profileId())
      .ifRevisionId(rev)
      .set({ hook })
      .commit({ visibility: "sync" });
    revalidatePath("/admin/delivery");
    return { ok: true, message: "Webhook registered." };
  } catch {
    return failure("Check the webhook list in Terminal before retrying.");
  }
}
async function readOrder(id: string) {
  if (typeof id !== "string" || !/^order\.[A-Za-z0-9_.-]{1,120}$/.test(id))
    throw Error("Invalid order.");
  const order = await writeClient.getDocument<ShipmentOrder>(id);
  if (
    order?._type !== "order" ||
    !order.terminalService ||
    order.terminalMode !== terminalMode() ||
    order.paymentProvider !== "paystack" ||
    !order.paymentId
  )
    throw Error("This order is unavailable for booking.");
  return order;
}
function summary(r: Offer) {
  return {
    service: r.service,
    carrier: r.carrier,
    fee: r.fee,
    description: r.description,
    transit: r.transit,
  };
}
export async function arrangeCourier(
  id: string,
  rev: string,
  confirm?: { service: string; fee: number; approved: true },
): Promise<{
  ok: boolean;
  message: string;
  preview?: ReturnType<typeof summary>;
}> {
  await access();
  const order = await readOrder(id);
  if (
    order._rev !== rev ||
    order.terminalShipmentId ||
    order.status !== "paid" ||
    order.packageStage !== "packed" ||
    (order.tailoringStage && order.tailoringStage !== "ready")
  )
    return failure(
      "Reload the order. Only paid, packed orders can be booked once.",
    );
  const { name, email, phone, line1, line2, country, state, city, postcode } =
    order.address;
  const parsed = checkoutAddressSchema.safeParse({
    name,
    email,
    phone,
    line1,
    line2: line2 || undefined,
    country,
    state,
    city,
    postcode,
  });
  if (
    !parsed.success ||
    validateDestination(parsed.data) ||
    !contact(parsed.data)
  )
    return failure(
      "Check the address, full name, postcode and international phone number.",
    );
  const a = parsed.data;
  const items = order.items.map((i) => ({
    name: i.productName,
    unitPrice: i.priceAtPurchase,
    quantity: i.quantity,
    shippingGrams: i.shippingGrams,
    hsCode: i.hsCode,
  }));
  try {
    const rates = await terminalRates(a, items, confirm ? a : undefined);
    const rate =
      rates.find((r) => r.service === order.terminalService) || rates[0];
    if (!rate)
      return failure(
        "No eligible pickup is available. Check the address and parcel with Terminal.",
      );
    if (
      !confirm ||
      confirm.approved !== true ||
      confirm.service !== rate.service ||
      confirm.fee !== rate.fee
    )
      return {
        ok: true as const,
        preview: summary(rate),
        message: confirm
          ? "The quote changed. Review the price and carrier again."
          : "Check the packed parcel and current price before booking.",
      };
    if (!rate.rateId || !rate.from || !rate.to || !rate.parcel)
      return failure(
        "Terminal did not return saved parcel details. Check this shipment in Terminal.",
      );
    const draft = z
      .object({ shipment_id: z.string().regex(/^SH-[A-Za-z0-9_-]{1,90}$/) })
      .parse(
        await terminal("/shipments", {
          address_from: rate.from,
          address_to: rate.to,
          parcel: rate.parcel,
          shipment_purpose: "commercial",
          metadata: { store_order: id },
        }),
      );
    // Bind a recoverable draft with an optimistic lock before the only wallet-debiting request.
    await writeClient
      .patch(id)
      .ifRevisionId(rev)
      .set({
        terminalState: "booking",
        terminalShipmentId: draft.shipment_id,
        terminalAmount: rate.fee,
        courierName: rate.carrier,
        carrierStatus: "Collection requested. Waiting for confirmation.",
      })
      .commit({ visibility: "sync" });
    try {
      const data = await terminal("/shipments/pickup", {
        shipment_id: draft.shipment_id,
        rate_id: rate.rateId,
        pickup_option: rate.pickup,
        duty_payer: "receiver",
        purchase_insurance: false,
      });
      const updated = await readOrder(id);
      if (updated.terminalState === "booking")
        await syncShipment(updated, data);
      return {
        ok: true as const,
        message: "Check the collection status and shipping label in Terminal.",
      };
    } catch {
      return failure(
        "Check the saved shipment in Terminal and sync its status. Do not book a second pickup.",
      );
    } finally {
      refreshShipment();
    }
  } catch {
    return failure(
      "Could not confirm this rate. Reload and check for an existing shipment before retrying.",
    );
  }
}
export async function syncCourier(id: string) {
  await access();
  const order = await readOrder(id);
  try {
    await syncShipment(order);
    return { ok: true, message: "Checked the shipment with Terminal." };
  } catch {
    return failure("Unable to sync. Check the shipment in Terminal.");
  }
}
