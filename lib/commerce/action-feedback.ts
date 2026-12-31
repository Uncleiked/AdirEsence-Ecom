import { ZodError } from "zod";

export class FormInputError extends Error {}
export type FormResult = { ok: boolean; message: string };

// Only explicitly authored validation messages are suitable for the browser.
export function safeFormError(error: unknown): FormResult {
  const changed =
    "This record changed elsewhere. Copy your edits, then reload and check the latest version before saving.";
  if (error instanceof FormInputError)
    return { ok: false, message: error.message };
  if (error instanceof ZodError) {
    const key = String(error.issues[0]?.path[0] ?? "");
    const hints: Record<string, string> = {
      marginPercent:
        "Enter a gross margin from 0 to 99.99%, with up to two decimal places.",
      yards: "Enter a base cut between 0.01 and 21.87 yards.",
      cuts: "Check each size cut. Use 0 to switch off a size or up to 21.87 yards.",
      tailoring: "Enter sewing cost in whole naira, or 0 if waived.",
      packaging: "Enter packaging cost in whole naira, or 0 if waived.",
      bundlePrice: "Enter the bundle price in whole naira.",
      bundleYards: "Enter the number of yards in a bundle.",
      phone: "Enter a valid delivery phone number.",
      country: "Enter a two-letter country code, such as NG.",
      name: "Enter the recipient’s full name.",
      line1: "Enter the delivery address.",
      city: "Enter the delivery city.",
      state: "Enter a state or region.",
    };
    return {
      ok: false,
      message: Object.hasOwn(hints, key)
        ? hints[key]
        : "Check the required fields and values, then save again.",
    };
  }
  const status = (error as { statusCode?: number } | null)?.statusCode;
  if (status === 409 || status === 412) return { ok: false, message: changed };
  if (status === 401 || status === 403)
    return {
      ok: false,
      message: "Save denied. Check your sign-in and editing permissions.",
    };
  if (status === 413)
    return {
      ok: false,
      message: "This file is too large. Choose a smaller image.",
    };
  return {
    ok: false,
    message:
      "We couldn’t confirm this change. Check your connection and reload before retrying.",
  };
}
