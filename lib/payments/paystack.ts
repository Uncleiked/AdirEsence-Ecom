import "server-only";
import { headers } from "next/headers";
import { resolveCheckoutBaseUrl } from "./app-url";
import { writeClient } from "@/sanity/lib/client";
import { getPaystackOrderIdentity } from "./paystack-reference";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { gatewayFields } from "./paystack-validation";
import {
  paystackCheckoutMetadataSchema,
  type PaystackCheckoutMetadata,
} from "@/lib/validation/checkout";

const paystackInitializeResponseSchema = z.object({
  status: z.boolean(),
  message: z.string().optional(),
  data: z
    .object({
      authorization_url: z
        .string()
        .url()
        .refine((u) => new URL(u).origin === "https://checkout.paystack.com"),
      access_code: z.string(),
      reference: z.string(),
    })
    .optional(),
});

const paystackVerifyResponseSchema = z.object({
  status: z.boolean(),
  message: z.string().optional(),
  data: z
    .object({
      status: z.string(),
      reference: z.string(),
    })
    .passthrough()
    .optional(),
});

export interface InitializePaystackTransactionInput {
  email: string;
  amountKobo: number;
  metadata: PaystackCheckoutMetadata;
  baseUrl: string;
}

export async function initializePaystackTransaction({
  email,
  amountKobo,
  metadata,
  baseUrl,
}: InitializePaystackTransactionInput): Promise<{
  authorizationUrl: string;
  reference: string;
}> {
  const snapshot = paystackCheckoutMetadataSchema.parse(metadata);
  if (
    snapshot.expectedAmountKobo !== amountKobo ||
    snapshot.userEmail !== email
  )
    throw Error("Inconsistent checkout");
  const reference = `PAY-${Date.now().toString(36).toUpperCase()}-${randomUUID().replaceAll("-", "")}`;
  const authorizationUrl = await startHostedPayment({
    email,
    amountKobo,
    reference,
    baseUrl,
    fields: gatewayFields(snapshot),
    cancelPath: "/shop/declined",
  });
  const { referenceHash } = getPaystackOrderIdentity(reference);
  await writeClient.create({
    _id: "checkout." + referenceHash,
    _type: "pendingCheckout",
    snapshot: JSON.stringify(snapshot),
  });
  return {
    authorizationUrl,
    reference,
  };
}

export async function getBaseUrl(): Promise<string> {
  const requestHeaders = await headers();

  return resolveCheckoutBaseUrl({
    configuredUrl: process.env.NEXT_PUBLIC_BASE_URL,
    requestOrigin: requestHeaders.get("origin"),
    forwardedHost:
      requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host"),
    forwardedProto: requestHeaders.get("x-forwarded-proto"),
    vercelUrl: process.env.VERCEL_URL,
  });
}

export async function startHostedPayment({
  email,
  amountKobo,
  reference,
  baseUrl,
  fields,
  cancelPath,
}: {
  email: string;
  amountKobo: number;
  reference: string;
  baseUrl: string;
  fields: ReturnType<typeof gatewayFields>;
  cancelPath: string;
}) {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;

  if (!secretKey) {
    throw new Error("PAYSTACK_SECRET_KEY is not configured");
  }

  const callbackUrl = new URL("/api/paystack/callback", baseUrl);
  const cancelUrl = new URL(cancelPath, baseUrl);
  cancelUrl.searchParams.set("reference", reference);

  const response = await fetch(
    "https://api.paystack.co/transaction/initialize",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        amount: amountKobo,
        currency: "NGN",
        reference,
        callback_url: callbackUrl.toString(),
        metadata: {
          ...fields,
          cancel_action: cancelUrl.toString(),
        },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    },
  );

  const responseBody: unknown = await response.json().catch(() => null);
  const result = paystackInitializeResponseSchema.safeParse(responseBody);

  if (
    !response.ok ||
    !result.success ||
    !result.data.status ||
    !result.data.data?.authorization_url
  ) {
    console.error("Paystack transaction initialization failed", {
      status: response.status,
      responseValid: result.success,
    });
    throw new Error("Failed to initialize Paystack payment");
  }

  if (result.data.data.reference !== reference) {
    throw new Error("Paystack returned an unexpected transaction reference");
  }

  return result.data.data.authorization_url;
}

export async function verifyPaystackTransaction(
  reference: string,
): Promise<unknown> {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    throw new Error("PAYSTACK_SECRET_KEY is not configured");
  }

  if (!/^[A-Za-z0-9.=-]{1,200}$/.test(reference)) {
    throw new Error("Invalid Paystack transaction reference");
  }

  const response = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: { Authorization: `Bearer ${secretKey}` },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    },
  );
  const responseBody: unknown = await response.json().catch(() => null);
  const result = paystackVerifyResponseSchema.safeParse(responseBody);

  if (
    !response.ok ||
    !result.success ||
    !result.data.status ||
    !result.data.data
  ) {
    throw new Error("Paystack could not verify the transaction");
  }

  if (result.data.data.reference !== reference) {
    throw new Error("Paystack returned an unexpected transaction reference");
  }

  return result.data.data;
}
