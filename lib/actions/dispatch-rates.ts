"use server";
import { quoteActive } from "@/lib/commerce/delivery-payment";
import { randomInt, randomUUID } from "node:crypto";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminAccess } from "@/sanity/lib/auth";
import { takeRateLimit } from "@/lib/security/rate-limit";
import { safeFormError, FormInputError } from "@/lib/commerce/action-feedback";
import {
  riderServices,
  type DeliveryBill,
} from "@/lib/commerce/delivery-payment";
import {
  parcelSchema,
  pickupWindow,
  shipbubbleRates,
  shipbubbleLabel,
  shipbubbleStatus,
} from "@/lib/commerce/shipbubble";
import {
  isPacked,
  loadDispatchOrder,
  startDeliveryPayment,
  settleDelivery,
  updateDispatch,
  type DispatchOrder,
} from "@/lib/payments/delivery";
import { paystackSuccessfulTransactionSchema } from "@/lib/payments/paystack-order";
import { verifyPaystackTransaction } from "@/lib/payments/paystack";

function refresh(id: string) {
  revalidatePath("/admin/orders");
  revalidatePath("/admin/orders/" + id);
  revalidatePath("/shop/orders/" + id);
  revalidatePath("/shop/orders");
}
function limit(user: string) {
  if (
    !takeRateLimit({ key: "dispatch-" + user, limit: 20, windowMs: 60000 })
      .allowed
  )
    throw new FormInputError("Wait a minute before trying again.");
}

export async function payDelivery(id: string, billId: string) {
  try {
    const { userId } = await auth();
    if (!userId)
      throw new FormInputError(
        "Sign in with the account that placed the order.",
      );
    limit(userId);
    const order = await loadDispatchOrder(id);
    if (!order || order.clerkUserId !== userId)
      throw new FormInputError("Check your account and reload the order.");
    const url = await startDeliveryPayment(order, billId);
    return { url };
  } catch (error) {
    return { error: safeFormError(error).message };
  }
}

const buyerInput = z.discriminatedUnion("action", [
  z.object({ action: z.literal("store") }),
  z.object({ action: z.literal("rider") }),
  z.object({
    action: z.literal("assign"),
    carrier: z.enum(riderServices),
    riderName: z.string().trim().min(2).max(80),
    reference: z.string().trim().min(3).max(60),
  }),
  z.object({ action: z.literal("release"), cancelled: z.literal(true) }),
]);

// A customer may change an unaccepted offer. Once Paystack is open, even
// an expired rate may still settle, so never erase a pending reference.
export async function chooseDelivery(id: string, rev: string, raw: unknown) {
  try {
    const { userId } = await auth();
    if (!userId) throw new FormInputError("Sign in to choose delivery.");
    limit(userId);
    const cmd = buyerInput.parse(raw);
    const o = await loadDispatchOrder(id);
    if (!o || o.clerkUserId !== userId || o._rev !== rev || !isPacked(o))
      throw new FormInputError(
        "Reload your order and check that it’s ready for collection.",
      );
    if (
      o.deliveryPaymentId ||
      o.deliveryBill?.paidAt ||
      o.courierBooking ||
      o.shippingFee !== 0 ||
      o.terminalShipmentId
    )
      throw new FormInputError(
        "Delivery is already in progress. Check your payment before changing it.",
      );
    const own = o.deliveryChoice === "rider";
    const pickup = o.riderPickup;
    const now = { trackingUpdatedAt: new Date().toISOString() };
    let message: string;
    if (cmd.action === "assign" || cmd.action === "release") {
      if (
        !own ||
        !pickup?.instructions ||
        !!pickup.reference !== (cmd.action === "release")
      )
        throw new FormInputError(
          "Check the store’s collection instructions and current rider.",
        );
      if (cmd.action === "assign") {
        await updateDispatch(o, {
          ...now,
          riderPickup: {
            instructions: pickup.instructions,
            carrier: cmd.carrier,
            riderName: cmd.riderName,
            reference: cmd.reference,
          },
          pickupCode: String(randomInt(100000, 1000000)),
          courierName: cmd.carrier,
        });
        message =
          "Rider saved. Share your collection code only with this rider.";
      } else {
        await updateDispatch(o, {
          ...now,
          riderPickup: { instructions: pickup.instructions },
          pickupCode: null,
          courierName: null,
        });
        message =
          "The old code is invalid. Add a new rider or request a store quote.";
      }
    } else {
      if (pickup?.reference)
        throw new FormInputError(
          "Cancel your ride and remove the assigned rider first.",
        );
      if (cmd.action === "rider" && own)
        throw new FormInputError("You’ve already chosen to arrange pickup.");
      if (
        cmd.action === "store" &&
        (quoteActive(o.deliveryBill?.expiresAt) ||
          (o.deliveryChoice === "store" && !o.deliveryBill))
      )
        throw new FormInputError(
          "You already have a quote or a request in progress.",
        );
      await updateDispatch(o, {
        ...now,
        deliveryChoice: cmd.action,
        deliveryBill: null,
        courierBatch: null,
        courierIndex: null,
        riderPickup: null,
        pickupCode: null,
        courierName: null,
        deliveryCalculation:
          cmd.action === "rider"
            ? "Customer arranges and pays the rider directly."
            : "Delivery quote requested. Review the fee before paying.",
      });
      message =
        cmd.action === "rider"
          ? "Pickup requested. Wait for the store’s instructions before booking."
          : "Quote requested. We’ll post it here.";
    }
    refresh(id);
    return { ok: true, message };
  } catch (error) {
    return safeFormError(error);
  }
}

const input = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("pickup"),
    instructions: z.string().trim().min(12).max(400),
  }),
  z.object({ action: z.literal("compare"), parcel: parcelSchema }),
  z.object({
    action: z.literal("manual"),
    carrier: z.enum(riderServices),
    fee: z.number().int().positive().max(5000000),
    eta: z.string().trim().min(1).max(110),
  }),
  z.object({
    action: z.literal("offer"),
    index: z.number().int().min(0).max(29),
  }),
  z.object({ action: z.literal("withdraw") }),
  z.object({ action: z.literal("verify") }),
  z.object({
    action: z.literal("book"),
    approved: z.literal(true),
    fee: z.number().int().positive(),
  }),
  z.object({
    action: z.literal("resolve"),
    confirmed: z.literal(true),
    code: z.string().trim().min(3).max(100),
  }),
]);

async function checkPayment(o: DispatchOrder) {
  if (!o.deliveryPaymentId || o.deliveryBill?.paidAt)
    throw new FormInputError("There is no pending payment to check.");
  const raw = await verifyPaystackTransaction(o.deliveryPaymentId);
  const charge = paystackSuccessfulTransactionSchema.safeParse(raw);
  if (charge.success) {
    await settleDelivery(charge.data);
    return "Paystack confirmed the delivery payment.";
  }
  const state = z.object({ status: z.string() }).parse(raw).status;
  if (state !== "failed" && state !== "abandoned")
    throw new FormInputError(
      "Payment is unresolved. Check this reference with Paystack before retrying.",
    );
  await updateDispatch(o, {
    deliveryPaymentId: null,
    deliveryPaymentUrl: null,
    deliveryCalculation:
      "Delivery payment was unsuccessful. The store will check the fare again.",
    deliveryBill: null,
    courierBatch: null,
    courierIndex: null,
  });
  return "Paystack reports a failed or abandoned session. Confirm the latest fare before sending another quote.";
}

async function book(o: DispatchOrder, amount: number) {
  const batch = o.courierBatch;
  const offer = batch?.offers[o.courierIndex ?? -1];
  const bill = o.deliveryBill;
  if (
    !batch ||
    !offer ||
    !bill?.paidAt ||
    bill.source !== "shipbubble" ||
    !o.deliveryPaymentId ||
    o.courierBooking ||
    offer.fee !== amount ||
    o.shippingFee !== amount ||
    bill.fee !== amount ||
    offer.cost > amount ||
    batch.mode !== shipbubbleStatus() ||
    !quoteActive(batch.expiresAt) ||
    batch.parcel.date < pickupWindow().min
  )
    throw new FormInputError(
      "Booking is unavailable or the rate expired. Check payment, the current fare and any existing booking before arranging pickup manually.",
    );
  // Claim the order before calling the wallet-debiting endpoint. Never automatically retry an uncertain debit.
  await updateDispatch(o, { courierBooking: "booking" });
  try {
    const label = await shipbubbleLabel(
      batch.token,
      offer.courierId,
      offer.serviceCode,
    );
    const locked = await loadDispatchOrder(o._id);
    if (!locked || locked.courierBooking !== "booking")
      throw Error("Booking lock changed");
    const review =
      !label.confirmed || label.cost == null || label.cost > amount;
    await updateDispatch(locked, {
      courierBooking: review ? "review" : "booked",
      courierCost: label.cost ?? null,
      trackingCode: label.code,
      trackingUrl: label.url,
      courierName: offer.carrier,
      carrierStatus: review
        ? "Store checking pickup."
        : "Pickup booked. Waiting for collection.",
      trackingUpdatedAt: new Date().toISOString(),
    });
    return review
      ? "Check the label and wallet in Shipbubble. Do not rebook."
      : "Pickup booked. Mark with carrier only after collection.";
  } catch {
    throw new FormInputError(
      "Booking outcome unknown. Check Shipbubble orders and wallet before any further action. Never book twice.",
    );
  }
}

async function change(o: DispatchOrder, command: z.infer<typeof input>) {
  if (o.deliveryChoice === "rider") {
    if (
      command.action !== "pickup" ||
      o.riderPickup?.reference ||
      o.deliveryPaymentId ||
      o.deliveryBill ||
      o.courierBooking
    )
      throw new FormInputError(
        "The customer is arranging pickup. Check their rider details.",
      );
    await updateDispatch(o, {
      riderPickup: { instructions: command.instructions },
      trackingUpdatedAt: new Date().toISOString(),
    });
    return "Pickup instructions posted to the buyer’s order.";
  }
  if (command.action === "pickup")
    throw new FormInputError("Wait for the buyer to select their own rider.");
  if (command.action === "verify") return checkPayment(o);
  if (command.action === "book") return book(o, command.fee);
  if (command.action === "resolve") {
    if (
      !o.deliveryBill?.paidAt ||
      o.deliveryBill.source !== "shipbubble" ||
      o.courierBooking === "booked"
    )
      throw new FormInputError("Check the paid order and its existing pickup.");
    // An operator can record an independently verified booking, never unlock another API debit.
    await updateDispatch(o, {
      courierBooking: "booked",
      trackingCode: command.code,
      trackingUrl: null,
      carrierStatus: "Pickup confirmed by the store.",
    });
    return "Recorded the booking reference. No courier was charged here.";
  }
  if (o.deliveryPaymentId || o.deliveryBill?.paidAt || o.courierBooking)
    throw new FormInputError(
      "Check the existing delivery payment before changing the quote.",
    );
  if (command.action === "withdraw") {
    await updateDispatch(o, {
      deliveryBill: null,
      deliveryCalculation:
        "Delivery quote withdrawn. The store will check the fare again.",
      courierBatch: null,
      courierIndex: null,
    });
    return "Quote withdrawn. You can check a new rate.";
  }
  if (o.deliveryBill)
    throw new FormInputError("Withdraw the current quote before replacing it.");
  if (command.action === "compare") {
    const result = await shipbubbleRates(o, command.parcel);
    const end = Math.min(
      Date.now() + 2 * 3600000,
      Date.parse(command.parcel.date + "T18:00:00+01:00"),
    );
    if (end <= Date.now())
      throw new FormInputError("Choose the next pickup date.");
    const batch = {
      ...result,
      offers: result.offers.map((r) => ({ ...r, _key: randomUUID() })),
      parcel: command.parcel,
      expiresAt: new Date(end).toISOString(),
    };
    await updateDispatch(o, { courierBatch: batch });
    return "Check the matched addresses and choose a pickup rate.";
  }
  let bill: DeliveryBill;
  if (command.action === "offer") {
    const batch = o.courierBatch;
    const option = batch?.offers[command.index];
    if (
      !option ||
      !batch ||
      batch.mode !== shipbubbleStatus() ||
      !quoteActive(batch.expiresAt)
    )
      throw new FormInputError("Compare rates again before sending this fee.");
    bill = {
      id: randomUUID(),
      source: "shipbubble",
      fee: option.fee,
      carrier: option.carrier,
      eta: option.eta,
      expiresAt: batch.expiresAt,
    };
  } else {
    bill = {
      id: randomUUID(),
      source: "manual",
      fee: command.fee,
      carrier: command.carrier,
      eta: command.eta,
      expiresAt: new Date(Date.now() + 15 * 60000).toISOString(),
    };
  }
  await updateDispatch(o, {
    deliveryBill: bill,
    deliveryChoice: "store",
    deliveryCalculation:
      "Delivery quoted separately. Review your payment in My orders.",
    courierIndex: command.action === "offer" ? command.index : null,
    ...(command.action === "manual" ? { courierBatch: null } : {}),
    trackingUpdatedAt: new Date().toISOString(),
  });
  return "Delivery fee posted to My orders. You can copy a reminder for the buyer.";
}

export async function manageDispatch(id: string, rev: string, raw: unknown) {
  const { userId } = await requireAdminAccess();
  try {
    limit(userId);
    const command = input.parse(raw);
    const o = await loadDispatchOrder(id);
    if (!o || o._rev !== rev || !isPacked(o))
      throw new FormInputError(
        "Reload the paid, packed order and check the Paystack mode.",
      );
    const message = await change(o, command);
    refresh(id);
    return { ok: true, message };
  } catch (error) {
    return safeFormError(error);
  }
}
