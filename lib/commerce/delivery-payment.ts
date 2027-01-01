// Only these fields are exposed to the buyer. Keep provider tokens and payment sessions server-side.
export type DeliveryBill = {
  id: string;
  carrier: string;
  fee: number;
  eta: string;
  expiresAt: string;
  paidAt?: string | null;
  source: "manual" | "shipbubble";
};
export const riderServices = [
  "Bolt Send",
  "inDrive",
  "GIG Logistics",
  "Speedaf",
  "Other courier",
] as const;
export type DeliveryChoice = "store" | "rider";
export type RiderPickup = {
  instructions: string;
  carrier?: string;
  riderName?: string;
  reference?: string;
};
export function quoteActive(expiresAt?: string | null, now = Date.now()) {
  return Date.parse(expiresAt || "") > now;
}
export function lagosTime(value: string) {
  return (
    new Date(value).toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Africa/Lagos",
    }) + " WAT"
  );
}
