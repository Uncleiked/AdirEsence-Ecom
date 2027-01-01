"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bike, Truck } from "lucide-react";
import { chooseDelivery, payDelivery } from "@/lib/actions/dispatch-rates";
import {
  lagosTime,
  riderServices,
  type DeliveryBill,
  type DeliveryChoice,
  type RiderPickup,
} from "@/lib/commerce/delivery-payment";
import { formatPrice } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const panel =
  "rounded-xl border bg-background p-4 sm:p-5 space-y-3 min-w-0 flex flex-col items-start";
const field =
  "block w-full rounded-lg bg-background border border-input p-2.5 mt-1 text-base font-normal";
const action = "whitespace-normal h-auto py-2.5 text-left";

export function DeliveryPayment({
  id,
  rev,
  packed,
  choice,
  pickup,
  code,
  paymentStarted,
  bill,
  expired,
}: {
  id: string;
  rev: string;
  packed: boolean;
  choice?: DeliveryChoice | null;
  pickup?: RiderPickup | null;
  code?: string | null;
  paymentStarted?: boolean;
  bill?: DeliveryBill | null;
  expired: boolean;
}) {
  const [busy, start] = useTransition();
  const [message, set] = useState<{ ok: boolean; message: string }>();
  const router = useRouter();
  const own = choice === "rider";
  const assigned = !!pickup?.reference;
  function change(command: object) {
    set(undefined);
    start(async () => {
      try {
        set(await chooseDelivery(id, rev, command));
      } catch {
        set({
          ok: false,
          message:
            "Check your connection and reload to confirm the delivery choice.",
        });
      }
      router.refresh();
    });
  }

  function pay() {
    if (!bill) return;
    set(undefined);
    start(async () => {
      try {
        const result = await payDelivery(id, bill.id);
        if (result.url) window.location.assign(result.url);
        else
          set({
            ok: false,
            message:
              result.error || "Refresh your order to check the current quote.",
          });
      } catch {
        set({
          ok: false,
          message:
            "We couldn’t open Paystack. Check your order before trying again.",
        });
      }
    });
  }

  return (
    <section
      className="mb-6 rounded-2xl border border-emerald-800/30 bg-emerald-50/60 dark:bg-emerald-950/30 p-4 sm:p-6 text-sm leading-relaxed space-y-3"
      aria-label="Delivery arrangements"
      aria-busy={busy}
    >
      <h2 className="font-semibold text-xl">
        {bill?.paidAt
          ? "Delivery paid"
          : !packed
            ? "Your pieces are paid for"
            : own
              ? "Your rider pickup"
              : paymentStarted
                ? "Delivery payment started"
                : "Your order is ready"}
      </h2>
      {bill?.paidAt ? (
        <p>
          {formatPrice(bill.fee)} paid for {bill.carrier} on{" "}
          {lagosTime(bill.paidAt)}. We’ll update your tracking after collection.
        </p>
      ) : !packed ? (
        <p>
          Once your parcel is packed, we’ll post a delivery quote here. You can
          pay us for delivery or arrange your own rider and pay them directly.
          Wait for the store’s pickup instructions before booking a rider.
        </p>
      ) : own ? (
        <fieldset disabled={busy} className="min-w-0 space-y-4">
          <p>
            Book and pay your courier directly. There’s no delivery payment to
            Adire Essence.
          </p>
          {pickup?.instructions ? (
            <div className={panel}>
              <h3 className="font-semibold text-base">Collection details</h3>
              <p className="whitespace-pre-line break-words w-full">
                {pickup.instructions}
              </p>
            </div>
          ) : (
            <p className="font-semibold">
              Wait for our team to post the collection address, contact and
              pickup hours here before you request a rider.
            </p>
          )}
          {assigned ? (
            <>
              <div className="rounded-xl bg-emerald-950 text-white p-5 space-y-2 break-words">
                <p>
                  {pickup?.carrier} · {pickup?.riderName} · {pickup?.reference}
                </p>
                <p className="text-emerald-100">Collection code</p>
                <p className="font-semibold tracking-[0.22em] text-3xl tabular-nums">
                  {code}
                </p>
                <p>
                  Share this store code only with your assigned rider. They’ll
                  need it to collect the parcel.
                </p>
              </div>
              <details>
                <summary className="cursor-pointer underline font-medium">
                  Change or cancel your rider
                </summary>
                <form
                  className="mt-3 space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    change({ action: "release", cancelled: true });
                  }}
                >
                  <label className="flex gap-2 items-start">
                    <input type="checkbox" required className="mt-1" />
                    I’ve cancelled the original booking with the courier.
                    Invalidate this code.
                  </label>
                  <Button type="submit" variant="outline" className={action}>
                    Remove rider
                  </Button>
                </form>
              </details>
            </>
          ) : (
            <>
              {pickup?.instructions && (
                <form
                  className="space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const form = new FormData(e.currentTarget);
                    change({
                      action: "assign",
                      carrier: form.get("carrier"),
                      riderName: form.get("riderName"),
                      reference: form.get("reference"),
                    });
                  }}
                >
                  <p>
                    Book in your preferred courier app, then share the rider’s
                    details with us to get a collection code.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="font-medium">
                      Courier
                      <select
                        required
                        className={field}
                        name="carrier"
                        defaultValue=""
                      >
                        <option value="" disabled>
                          Choose a courier
                        </option>
                        {riderServices.map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </label>
                    <label className="font-medium">
                      Rider’s name
                      <input
                        className={field}
                        name="riderName"
                        required
                        minLength={2}
                        maxLength={80}
                      />
                    </label>
                    <label className="font-medium sm:col-span-2">
                      Vehicle plate or booking reference
                      <input
                        name="reference"
                        className={field}
                        required
                        minLength={3}
                        maxLength={60}
                        aria-describedby="ref-hint"
                      />
                    </label>
                  </div>
                  <p id="ref-hint" className="text-xs">
                    Never enter a courier PIN, payment code or password here.
                  </p>
                  <Button type="submit" className={action}>
                    Confirm rider and get code
                  </Button>
                </form>
              )}
              <button
                type="button"
                className="underline font-medium"
                onClick={() => change({ action: "store" })}
              >
                Request a store delivery quote instead
              </button>
            </>
          )}
        </fieldset>
      ) : (
        <fieldset
          className={
            "min-w-0 grid gap-3 " + (!paymentStarted ? "sm:grid-cols-2" : "")
          }
          disabled={busy}
        >
          <div className={panel}>
            <h3 className="flex gap-2 items-center font-semibold text-base">
              <Truck size={20} aria-hidden />
              Store delivery
            </h3>
            {bill && !expired ? (
              <>
                <div className="w-full font-medium">
                  <span className="text-xl block tabular-nums">
                    {formatPrice(bill.fee)}
                  </span>
                  <p>
                    {bill.carrier}
                    {bill.eta ? " · " + bill.eta : ""}
                  </p>
                </div>
                <p>
                  Valid until {lagosTime(bill.expiresAt)}. Once you open
                  Paystack, your choice is locked while we check payment.
                </p>
                {paymentStarted && (
                  <p>If you’ve already paid, wait for confirmation.</p>
                )}
                <Button className={action} onClick={pay}>
                  {paymentStarted
                    ? "Resume delivery payment"
                    : "Pay " + formatPrice(bill.fee) + " for delivery"}
                </Button>
              </>
            ) : paymentStarted ? (
              <p>
                This quote has expired while payment is being checked. Please
                wait for confirmation or contact us before paying again.
              </p>
            ) : bill || choice !== "store" ? (
              <>
                <p className="flex-1">
                  {bill
                    ? "Your quote expired. Request the latest fare here."
                    : "We’ll send a quote here for your address. Review it before paying through Paystack."}
                </p>
                <Button
                  className={action}
                  onClick={() => change({ action: "store" })}
                >
                  {bill ? "Request a fresh quote" : "Request a quote"}
                </Button>
              </>
            ) : (
              <p>
                Quote requested. We’ll post the courier, fee and delivery
                estimate here for you to review.
              </p>
            )}
          </div>
          {!paymentStarted && (
            <div className={panel}>
              <h3 className="flex gap-2 items-center font-semibold text-base">
                <Bike size={20} aria-hidden />
                Your own rider
              </h3>
              <p className="flex-1">
                Arrange collection with Bolt Send, inDrive or another courier.
                You pay the rider directly.{" "}
                {bill && "This replaces your unpaid quote."}
              </p>
              <Button
                variant="outline"
                className={action}
                onClick={() => change({ action: "rider" })}
              >
                Arrange my own rider
              </Button>
            </div>
          )}
        </fieldset>
      )}
      <div role="status" className="font-medium">
        {busy ? "Updating delivery…" : message?.ok && message.message}
      </div>
      {!busy && message && !message.ok && (
        <p
          role="alert"
          className="font-semibold text-amber-800 dark:text-amber-200"
        >
          {message.message}
        </p>
      )}
      <Link
        href="/contact"
        className="inline-block underline underline-offset-4"
      >
        Get help with delivery
      </Link>
    </section>
  );
}
