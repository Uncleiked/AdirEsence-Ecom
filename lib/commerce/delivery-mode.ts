import "server-only";

// Select new checkouts only. Keep the original Terminal integration for its existing orders and callbacks.
export function atDispatch() {
  const mode = process.env.DELIVERY_PROVIDER?.trim();
  if (mode === "legacy") return false;
  if (!mode || mode === "dispatch") return true;
  throw new Error("Unknown DELIVERY_PROVIDER. Choose dispatch or legacy.");
}
