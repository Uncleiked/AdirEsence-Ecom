import { z } from "zod";
import {
  checkoutAddressSchema,
  paystackCheckoutMetadataSchema,
  type PaystackCheckoutMetadata,
  fabricSelectionSchema,
} from "../validation/checkout.ts";

const paystackNumericValue = z
  .union([
    z.number(),
    z
      .string()
      .trim()
      .regex(/^\d+(?:\.\d+)?$/),
  ])
  .transform(Number);

const paystackOrderItemSchema = z
  .object({
    productId: z.string().trim().min(1).max(200),
    name: z.string().trim().min(1).max(200),
    quantity: paystackNumericValue.pipe(
      z.number().finite().int().positive().max(100),
    ),
    unitPrice: paystackNumericValue.pipe(z.number().finite().nonnegative()),
    sizing: z
      .object({
        version: paystackNumericValue.pipe(z.literal(1)),
        mode: z.enum(["trouser", "shorts", "skirt"]),
        fitProfile: z.enum(["men", "women", "unisex"]),
        unit: z.enum(["in", "cm"]),
        waist: paystackNumericValue.pipe(z.number().finite().positive()),
        hip: paystackNumericValue.pipe(z.number().finite().positive()),
        length: paystackNumericValue.pipe(z.number().finite().positive()),
        lengthType: z.enum(["insideLeg", "shortInseam", "skirtLength"]),
      })
      .passthrough()
      .optional(),
    heightCm: paystackNumericValue
      .pipe(z.number().int().min(90).max(250))
      .optional(),
    fulfilment: z.enum(["ready", "custom"]).optional(),
    colour: z.string().max(80).optional(),
    alphaSize: z
      .enum(["S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"])
      .optional(),
    customization: fabricSelectionSchema
      .extend({
        version: paystackNumericValue.pipe(z.literal(1)),
        fabricUsageYards: paystackNumericValue
          .pipe(z.number().positive().max(21.87).multipleOf(0.01))
          .optional(),
        fabricUsageCm: paystackNumericValue.pipe(
          z.number().int().positive().max(2000),
        ),
      })
      .strip()
      .optional(),
  })
  .passthrough();

/**
 * Paystack serializes custom metadata scalar values as strings and may append
 * gateway-owned fields such as `referrer`. Normalize only the fields required
 * for fulfillment, while retaining strict constraints on their values.
 */
export const paystackReturnedMetadataSchema = z
  .object({
    version: z
      .union([
        z.literal(1),
        z.literal("1"),
        z.literal(2),
        z.literal("2"),
        z.literal(3),
        z.literal("3"),
        z.literal(4),
        z.literal("4"),
      ])
      .transform((version) => Number(version) as 1 | 2 | 3 | 4),
    clerkUserId: z.string().trim().min(1).max(200),
    userEmail: z.string().email().max(254),
    sanityCustomerId: z.string().trim().min(1).max(200),
    items: z.array(paystackOrderItemSchema).min(1).max(50),
    shippingFee: paystackNumericValue.pipe(z.number().finite().nonnegative()),
    deliveryDays: paystackNumericValue
      .pipe(z.number().int().min(0).max(90))
      .optional(),
    serviceCharge: paystackNumericValue.pipe(z.number().finite().nonnegative()),
    expectedAmountKobo: paystackNumericValue.pipe(
      z.number().finite().int().positive(),
    ),
    address: checkoutAddressSchema,
    cancel_action: z.string().url().optional(),
  })
  .passthrough();

// Keep contact details, height and item configuration out of gateway metadata.
// Earlier payloads can still identify existing orders when a charge is retried.
export const gatewayReceiptSchema = z.union([
  z.object({
    version: z.union([z.literal(5), z.literal("5")]),
    clerkUserId: z.string().min(1).max(200),
    expectedAmountKobo: paystackNumericValue.pipe(z.number().int().positive()),
  }),
  paystackReturnedMetadataSchema,
]);
export function gatewayFields(metadata: PaystackCheckoutMetadata) {
  return {
    version: 5,
    clerkUserId: metadata.clerkUserId,
    expectedAmountKobo: metadata.expectedAmountKobo,
  };
}
export function readCheckoutSnapshot(
  snapshot: string,
  payment: {
    amount: number;
    customer: { email?: string };
    metadata: { clerkUserId: string; expectedAmountKobo: number };
  },
) {
  const metadata = paystackCheckoutMetadataSchema.parse(JSON.parse(snapshot));
  if (
    metadata.expectedAmountKobo !== payment.amount ||
    payment.metadata.expectedAmountKobo !== payment.amount ||
    metadata.clerkUserId !== payment.metadata.clerkUserId ||
    metadata.userEmail.toLowerCase() !==
      payment.customer.email?.trim().toLowerCase()
  ) {
    throw Error("Charge does not match checkout");
  }
  return metadata;
}
