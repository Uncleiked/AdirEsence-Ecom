"use server";
import { auth } from "@clerk/nextjs/server";
import { quoteDestination } from "@/lib/commerce/quotes";
import { parcelForCart } from "@/lib/commerce/parcel";
import { atDispatch } from "@/lib/commerce/delivery-mode";
import { terminalMode } from "@/lib/commerce/terminal";
import {
  checkoutItemsSchema,
  checkoutAddressSchema,
} from "@/lib/validation/checkout";
import { takeRateLimit } from "@/lib/security/rate-limit";
export async function deliveryQuote(data: unknown, cart?: unknown) {
  const { userId } = await auth();
  if (
    !userId ||
    !takeRateLimit({ key: "route-" + userId, limit: 30, windowMs: 60000 })
      .allowed
  )
    return {
      error: "Please sign in or wait a minute before requesting another rate.",
    };
  const parsed = checkoutAddressSchema
    .pick({
      line1: true,
      city: true,
      state: true,
      postcode: true,
      country: true,
    })
    .safeParse(data);
  if (!parsed.success) return { error: "Check your delivery address." };
  try {
    const items = checkoutItemsSchema.safeParse(cart);
    if ((atDispatch() || terminalMode() !== "off") && !items.success)
      return { error: "Check the pieces in your bag." };
    const lines = items.success ? await parcelForCart(items.data) : [];
    return await quoteDestination(parsed.data, lines);
  } catch {
    return { error: "We couldn’t calculate delivery. Try again." };
  }
}
