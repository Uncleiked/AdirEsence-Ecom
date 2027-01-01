import { Check, Truck, ArrowUpRight, PackageCheck } from "lucide-react";
import {
  estimate,
  labels,
  stepsFor,
  milestone,
  type Timeline,
} from "@/lib/commerce/tracking";
import { riderFor } from "@/lib/commerce/dispatch";
import { OrderRefresh } from "./OrderRefresh";
function when(date?: string | null) {
  return date && Number.isFinite(Date.parse(date))
    ? new Date(date).toLocaleString("en-GB", {
        timeZone: "Africa/Lagos",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }) + " WAT"
    : "";
}
export function Tracking({
  order,
  rider,
}: {
  order: Timeline;
  rider?: Awaited<ReturnType<typeof riderFor>>;
}) {
  const update = rider?.update;
  const step = update?.nearby
    ? "nearby"
    : update && order.status === "shipped"
      ? "shipped"
      : milestone(order);
  const steps = stepsFor(order);
  const active = steps.indexOf(step);
  const ongoing = active >= 0 && step !== "delivered";
  const url = order.trackingUrl?.startsWith("https://")
    ? order.trackingUrl
    : null;
  const events = order.trackingEvents || [];
  return (
    <section
      aria-label="Order tracking"
      className="my-5 overflow-hidden rounded-2xl border bg-background shadow-sm"
    >
      {ongoing && <OrderRefresh />}
      <header className="flex flex-wrap items-start justify-between gap-4 bg-emerald-950 text-white p-5 sm:p-6">
        <div aria-live="polite">
          <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-200">
            {step === "delivered" ? (
              <PackageCheck size={16} />
            ) : (
              <Truck size={16} />
            )}
            Order tracking
          </p>
          <h2 className="text-2xl font-semibold">{labels[step]}</h2>
          {ongoing && (
            <p className="mt-1 text-xs text-emerald-100">
              Checks for updates every 12 seconds
            </p>
          )}
        </div>
        {ongoing && step !== "inventory_issue" && (
          <div className="sm:text-right">
            <p className="text-xs text-emerald-100">
              {order.deliveryAtDispatch &&
              order.status === "paid" &&
              (!order.estimatedDate || order.packageStage === "packed")
                ? order.packageStage === "packed"
                  ? "Next step"
                  : "Estimated preparation"
                : "Estimated arrival"}
            </p>
            <p className="text-xl font-medium">
              {update?.minutes
                ? "About " + update.minutes + " min"
                : step === "nearby"
                  ? "Arriving soon"
                  : estimate(order)}
            </p>
          </div>
        )}
      </header>
      <div className="p-5 space-y-5 sm:p-6">
        {order.deliveryChoice === "rider" && order.status === "shipped" && (
          <p className="text-sm font-medium" role="status">
            Collection code verified. The buyer’s rider collected the parcel.
          </p>
        )}
        {order.carrierStatus && (
          <p className="text-sm font-medium" role="status">
            {order.carrierStatus}
          </p>
        )}
        {step === "queued" && (
          <p className="text-sm">
            Your order will ship together after tailoring.{" "}
            {order.tailoringStage === "ready"
              ? "Sewing is complete. Packing is next."
              : order.tailoringStage === "cutting"
                ? "Your fabric is being cut."
                : order.tailoringStage === "sewing"
                  ? "Your piece is being sewn."
                  : ""}
          </p>
        )}
        {active >= 0 && (
          <ol className="grid gap-y-2 md:flex">
            {steps.map((key, i) => {
              const complete = i < active || step === "delivered",
                current = active === i;
              const time =
                events.findLast((e) => e.stage === key)?.at ||
                (key === "paid"
                  ? order.createdAt
                  : key === "nearby"
                    ? update?.at
                    : null);
              return (
                <li
                  key={key}
                  aria-current={current ? "step" : undefined}
                  className="relative flex flex-1 gap-3 items-center md:flex-col md:items-start md:gap-2"
                >
                  {i < steps.length - 1 && (
                    <span
                      className={
                        "absolute left-3 top-6 h-[calc(100%-1rem)] w-0.5 md:top-3 md:left-5 md:h-0.5 md:w-full " +
                        (complete ? "bg-emerald-600" : "bg-muted")
                      }
                    />
                  )}
                  <span
                    className={
                      "z-10 grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold " +
                      (current
                        ? "bg-emerald-700 text-white ring-4 ring-emerald-500/20"
                        : complete
                          ? "bg-emerald-700 text-white"
                          : "bg-muted text-muted-foreground")
                    }
                  >
                    {complete ? <Check size={15} /> : i + 1}
                  </span>
                  <span
                    className={
                      "flex grow justify-between gap-2 py-1 text-xs md:block md:pr-1 " +
                      (i <= active ? "font-semibold" : "text-muted-foreground")
                    }
                  >
                    {labels[key]}
                    {time && i <= active && (
                      <time className="block text-[11px] font-normal text-muted-foreground md:mt-1">
                        {when(time)}
                      </time>
                    )}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
        {step === "inventory_issue" && (
          <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-950">
            Payment received. The store is confirming availability before
            preparing your order.
          </p>
        )}
        {update && (
          <p className="rounded-xl bg-emerald-100 px-4 py-3 text-sm text-emerald-950">
            {update.metres != null
              ? (update.metres <= 500
                  ? "Within about 500 m"
                  : (update.metres / 1000).toFixed(1) + " km away") +
                " · approximate straight-line distance"
              : update.nearby
                ? "The rider reported being nearby."
                : "The rider sent an arrival update."}{" "}
            · {when(update.at)}
          </p>
        )}
        {order.publicNote && (
          <p className="border-l-2 border-emerald-600 pl-3 text-sm break-words">
            {order.publicNote}
          </p>
        )}
        {(order.trackingCode || order.courierName || url) && (
          <div className="flex flex-wrap justify-between items-center gap-3 border-t pt-4 text-sm">
            <p className="break-all">
              <strong>{order.courierName || "Courier"}</strong>
              {order.trackingCode && " · " + order.trackingCode}
            </p>
            {url && (
              <a
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline underline-offset-4"
                href={url}
              >
                Track with courier <ArrowUpRight size={16} />
              </a>
            )}
          </div>
        )}
        {order.trackingUpdatedAt && (
          <p className="text-xs text-muted-foreground">
            Store update · {when(order.trackingUpdatedAt)}
          </p>
        )}
        {order.deliveryCalculation && (
          <p className="text-xs text-muted-foreground break-words">
            {order.deliveryCalculation}
          </p>
        )}
      </div>
    </section>
  );
}
