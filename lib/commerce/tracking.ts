export const stages = ["queued", "cutting", "sewing", "ready"] as const;
export const stageName = {
  queued: "Being tailored",
  cutting: "Cutting",
  sewing: "Sewing",
  ready: "Tailoring complete",
};
export const labels = {
  paid: "Payment received",
  inventory_issue: "Stock check",
  ...stageName,
  packing: "Being packed",
  packed: "Awaiting pickup",
  shipped: "With carrier",
  nearby: "Rider nearby",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
} as const;
export type Step = keyof typeof labels;
export type Timeline = {
  deliveryChoice?: string | null;
  riderPickup?: {
    instructions?: string | null;
    reference?: string | null;
    carrier?: string | null;
  } | null;
  deliveryAtDispatch?: boolean | null;
  deliveryBill?: { paidAt?: string | null; source?: string | null } | null;
  deliveryPaymentId?: string | null;
  courierBooking?: string | null;
  terminalService?: string | null;
  terminalShipmentId?: string | null;
  workingDays?: boolean | null;
  carrierStatus?: string | null;
  readyDays?: number | null;
  customMin?: number | null;
  customMax?: number | null;
  packageStage?: string | null;
  trackingUpdatedAt?: string | null;
  trackingEvents?: { stage?: string | null; at?: string | null }[] | null;
  courierName?: string | null;
  trackingUrl?: string | null;
  publicNote?: string | null;
  deliveryCalculation?: string | null;
  createdAt?: string | null;
  status?: string | null;
  deliveryDays?: number | null;
  tailoringStage?: string | null;
  trackingCode?: string | null;
  estimatedDate?: string | null;
  items?: Array<{ fulfilment?: string | null; customization?: unknown }> | null;
};
export function estimate(o: Timeline) {
  if (o.status === "delivered") return "Delivered";
  if (o.status === "cancelled" || o.status === "refunded") return "Closed";
  if (o.status === "inventory_issue") return "Stock check in progress";
  const custom = isTailored(o);
  const d = Date.parse(o.createdAt || "");
  const fmt = (ms: number) =>
    new Date(ms).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      timeZone: "Africa/Lagos",
    });
  const date = (days: number) => {
    let t = d;
    if (custom && o.workingDays) {
      // The day after payment is the first possible workday. Lagos is UTC+1 year-round.
      for (let n = 0; n < days;) {
        t += 86400000;
        const weekday = new Date(t + 3600000).getUTCDay();
        if (weekday !== 0 && weekday !== 6) n++;
      }
    } else t += days * 86400000;
    return fmt(t + (o.deliveryDays || 0) * 86400000);
  };
  if (
    o.deliveryAtDispatch &&
    o.status === "paid" &&
    o.packageStage === "packed"
  ) {
    if (o.deliveryChoice === "rider")
      return o.riderPickup?.reference
        ? "Rider expected"
        : o.riderPickup?.instructions
          ? "Book your rider"
          : "Awaiting pickup details";
    if (o.deliveryBill?.paidAt) return "Pickup pending";
    if (o.deliveryBill) return "Review delivery";
    return o.deliveryChoice === "store" ? "Quote requested" : "Choose delivery";
  }
  if (o.estimatedDate && Number.isFinite(Date.parse(o.estimatedDate)))
    return fmt(Date.parse(o.estimatedDate));
  if (o.deliveryAtDispatch && o.status === "shipped")
    return "Courier update pending";
  if (!Number.isFinite(d)) return "Awaiting an update";
  return custom
    ? date(o.customMin ?? 7) + " – " + date(o.customMax ?? 14)
    : date(o.readyDays ?? 3);
}

export function isTailored(o: Timeline) {
  return Boolean(
    o.tailoringStage ||
    o.items?.some(
      (i) => i.fulfilment === "custom" || (!i.fulfilment && i.customization),
    ),
  );
}
export function currentStep(o: Timeline): Step {
  if (
    o.status === "delivered" ||
    o.status === "cancelled" ||
    o.status === "refunded" ||
    o.status === "inventory_issue"
  )
    return o.status;
  if (o.status === "shipped")
    return o.packageStage === "nearby" ? "nearby" : "shipped";
  if (o.packageStage === "packing" || o.packageStage === "packed")
    return o.packageStage;
  return isTailored(o)
    ? (stages.find((s) => s === o.tailoringStage) ?? "queued")
    : "paid";
}
export function milestone(o: Timeline): Step {
  const stage = currentStep(o);
  return stages.some((s) => s === stage) ? "queued" : stage;
}
export function stepsFor(o: Timeline): Step[] {
  return [
    "paid",
    ...(o.status === "inventory_issue" ? ["inventory_issue" as const] : []),
    ...(isTailored(o) ? (["queued"] as const) : []),
    "packing",
    "packed",
    "shipped",
    "nearby",
    "delivered",
  ];
}
// Payment is recorded only by the gateway. Store staff handle the steps after it.
export function dispatchOptions(o: Timeline): Step[] {
  const step = currentStep(o);
  if (!["inventory_issue", "paid", "shipped"].includes(o.status || ""))
    return [];
  if (step === "inventory_issue")
    return [step, isTailored(o) ? "queued" : "paid", "cancelled"];
  if (step === "shipped" || step === "nearby")
    return o.terminalShipmentId
      ? ["shipped", "nearby", "delivered"]
      : ["shipped", "nearby", "delivered", "cancelled"];
  if (step === "queued" || step === "cutting" || step === "sewing")
    return [step, "cancelled"];
  if (o.terminalShipmentId) return [step];
  if (o.deliveryAtDispatch) {
    if (o.courierBooking === "booking" || o.courierBooking === "review")
      return [step];
    if (o.deliveryChoice === "rider") {
      if (o.deliveryPaymentId || o.deliveryBill || o.courierBooking)
        return [step];
      return step === "packed" && o.riderPickup?.reference
        ? ["packed", "shipped", "cancelled"]
        : [step, "cancelled"];
    }
    if (o.deliveryChoice === "store" && !o.deliveryBill && !o.deliveryPaymentId)
      return [step, "cancelled"];
    if (o.deliveryBill?.paidAt) {
      const booked =
        o.deliveryBill.source !== "shipbubble" || o.courierBooking === "booked";
      return step === "packed" && booked
        ? ["packed", "shipped", "cancelled"]
        : [step, "cancelled"];
    }
    if (o.deliveryPaymentId) return [step];
    if (o.deliveryBill) return [step, "cancelled"];
    return [...new Set<Step>([step, "packing", "packed", "cancelled"])];
  }
  const options: Step[] = [step, "packing", "packed", "cancelled"];
  if (!o.terminalService) options.splice(3, 0, "shipped");
  return [...new Set(options)];
}
export function dispatchUpdate(o: Timeline, next: Step) {
  if (!dispatchOptions(o).includes(next))
    throw Error("Unavailable delivery stage");
  const status =
    next === "nearby"
      ? "shipped"
      : ["delivered", "shipped", "cancelled", "inventory_issue"].includes(next)
        ? next
        : "paid";
  return {
    status,
    packageStage: ["packing", "packed", "nearby"].includes(next) ? next : null,
    ...(next === "queued" ? { tailoringStage: next } : {}),
  };
}
export type Point = { lat: number; lng: number };
export function distanceMetres(a: Point, b: Point) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((a.lat - b.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) *
      Math.cos(b.lat * rad) *
      Math.sin(((a.lng - b.lng) * rad) / 2) ** 2;
  return Math.round(12742000 * Math.asin(Math.min(1, Math.sqrt(h))));
}
export type RiderUpdate = {
  at: string;
  minutes?: number | null;
  metres?: number | null;
  nearby: boolean;
};
export function riderStatus(p: RiderUpdate | null, now = Date.now()) {
  if (!p) return null;
  const age = now - Date.parse(p.at);
  if (!(age >= 0 && age <= (p.metres == null ? 600000 : 120000))) return null;
  return {
    nearby: p.nearby || (p.metres != null && p.metres <= 500),
    metres: p.metres,
    minutes:
      p.minutes && age < p.minutes * 60000
        ? Math.ceil(p.minutes - age / 60000)
        : null,
    at: p.at,
  };
}
