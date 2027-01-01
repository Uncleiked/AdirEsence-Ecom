"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { manageDispatch } from "@/lib/actions/dispatch-rates";
import { lagosTime, riderServices } from "@/lib/commerce/delivery-payment";
import { formatPrice } from "@/lib/utils";
import type { AdminOrderDetail } from "@/sanity/lib/admin-queries";
import { field, panel, primary } from "./Operations";

function walletPrice(cost: number) {
  return "₦" + cost.toLocaleString("en-NG", { maximumFractionDigits: 2 });
}

function ParcelSummary({
  batch,
}: {
  batch: NonNullable<AdminOrderDetail["courierBatch"]>;
}) {
  const p = batch.parcel;
  return (
    <div className="space-y-1 break-words">
      <p>
        From {batch.from}
        <br />
        To {batch.to}
      </p>
      <p>
        {p.kg} kg · {p.length} × {p.width} × {p.height} cm · Pickup {p.date}
      </p>
      <p>Rate valid until {lagosTime(batch.expiresAt)}</p>
    </div>
  );
}

export function DispatchRates({
  id,
  rev,
  packed,
  choice,
  pickup,
  mode,
  dates,
  bill,
  batch,
  selectedIndex,
  booking,
  cost,
  reference,
  expired,
}: {
  id: string;
  rev: string;
  packed: boolean;
  choice?: AdminOrderDetail["deliveryChoice"];
  pickup?: AdminOrderDetail["riderPickup"];
  mode: string;
  dates: { min: string; max: string };
  bill: AdminOrderDetail["deliveryBill"];
  batch: AdminOrderDetail["courierBatch"];
  selectedIndex?: number;
  booking?: string;
  cost?: number;
  reference?: string;
  expired: boolean;
}) {
  const [busy, start] = useTransition();
  const [editedRates, setEditedRates] = useState<string>();
  const [copied, setCopied] = useState("");
  const [message, set] = useState<{ ok: boolean; message: string }>();
  const router = useRouter();
  const api = mode === "live" || mode === "sandbox";
  const active = bill && !bill.paidAt;
  const locked = booking === "booking" || booking === "review";
  const selected = batch?.offers[selectedIndex ?? -1];
  async function copyReminder() {
    if (!bill || bill.paidAt || expired) return;
    try {
      await navigator.clipboard.writeText(
        "Your Adire Essence order is packed. " +
          bill.carrier +
          " delivery is " +
          formatPrice(bill.fee) +
          ". Sign in to pay by " +
          lagosTime(bill.expiresAt) +
          " or arrange your own rider. Review your order at " +
          window.location.origin +
          "/shop/orders/" +
          id,
      );
      setCopied(bill.id);
    } catch {
      set({
        ok: false,
        message: "Couldn’t copy. Ask the buyer to open the order in My orders.",
      });
    }
  }
  function run(command: object) {
    set(undefined);
    start(async () => {
      try {
        set(await manageDispatch(id, rev, command));
      } catch {
        set({
          ok: false,
          message:
            "Reload this order and check the courier dashboard before retrying.",
        });
      }
      router.refresh();
    });
  }
  return (
    <section
      className={panel + " border-emerald-800/30 text-sm leading-relaxed"}
      aria-label="Delivery payment"
      aria-busy={busy}
    >
      <header className="flex flex-wrap justify-between items-center gap-2">
        <h2 className="font-semibold text-lg">Delivery after packing</h2>
        <span className="font-semibold text-emerald-800 dark:text-emerald-300">
          {choice === "rider"
            ? "Buyer’s rider"
            : bill?.paidAt
              ? "Delivery paid"
              : active
                ? reference
                  ? "Checking payment"
                  : expired
                    ? "Expired"
                    : "Awaiting payment"
                : packed
                  ? choice === "store"
                    ? "Quote requested"
                    : "Ready to quote"
                  : "Clothes paid"}
        </span>
      </header>
      {!packed ? (
        <p>
          Finish any tailoring and mark the parcel as packed to get a current
          fare. Payment for the pieces is already recorded.
        </p>
      ) : (
        <fieldset disabled={busy} className="space-y-4 min-w-0">
          {choice === "rider" ? (
            <>
              <p>
                The buyer pays their courier directly. Do not book a rider or
                collect a delivery fee.
              </p>
              {pickup?.reference ? (
                <div className="space-y-2 border-t pt-4 break-words">
                  <h3 className="font-semibold">
                    {pickup.carrier} · {pickup.riderName}
                  </h3>
                  <p>Rider identifier · {pickup.reference}</p>
                  <p className="whitespace-pre-line">{pickup.instructions}</p>
                  <p>
                    Match the rider’s details at collection. Choose{" "}
                    <strong>With carrier</strong> under Update delivery and
                    verify the rider’s six-digit code before releasing the
                    parcel.
                  </p>
                </div>
              ) : (
                <form
                  key={pickup?.instructions}
                  className="space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    run({
                      action: "pickup",
                      instructions: new FormData(e.currentTarget).get(
                        "instructions",
                      ),
                    });
                  }}
                >
                  <label className="block font-medium">
                    Pickup instructions for this buyer
                    <textarea
                      name="instructions"
                      required
                      minLength={12}
                      maxLength={400}
                      rows={4}
                      defaultValue={pickup?.instructions || ""}
                      className={field}
                      placeholder="Collection point, hours in Lagos time and business phone number"
                    />
                  </label>
                  <p>
                    Share a staffed collection point. The buyer will see these
                    details in My orders and can book their rider.
                  </p>
                  <button className={primary}>
                    {pickup?.instructions
                      ? "Update pickup details"
                      : "Send pickup details"}
                  </button>
                </form>
              )}
            </>
          ) : bill ? (
            <>
              <div className="border-y py-3">
                <p className="flex flex-wrap justify-between gap-2 text-base font-semibold">
                  <span>{bill.carrier}</span>
                  <span>Buyer fee · {formatPrice(bill.fee)}</span>
                </p>
                <p>
                  {bill.eta} ·{" "}
                  {bill.paidAt
                    ? "Paid " + lagosTime(bill.paidAt)
                    : "Valid until " + lagosTime(bill.expiresAt)}
                </p>
                {bill.source === "shipbubble" && batch && selected && (
                  <div className="mt-3 space-y-2">
                    <p className="font-medium">
                      Quoted wallet cost · {walletPrice(selected.cost)}
                    </p>
                    <ParcelSummary batch={batch} />
                  </div>
                )}
                {reference && (
                  <p className="text-xs break-all text-muted-foreground mt-2">
                    Paystack · {reference}
                  </p>
                )}
              </div>
              {active ? (
                reference ? (
                  <>
                    <p>
                      Payment started. Keep the quote locked until Paystack
                      confirms the outcome. Failed or abandoned attempts are
                      cleared after verification.
                    </p>
                    <button
                      className={primary}
                      onClick={() => run({ action: "verify" })}
                    >
                      Check Paystack payment
                    </button>
                  </>
                ) : (
                  <>
                    <p>
                      {expired
                        ? "Withdraw this fee and get a new rate."
                        : "Posted in My orders. Copy a reminder if needed. No automatic email is sent."}
                    </p>
                    {!expired && (
                      <button
                        type="button"
                        className={primary}
                        onClick={copyReminder}
                      >
                        {copied === bill.id
                          ? "Reminder copied"
                          : "Copy buyer reminder"}
                      </button>
                    )}
                    <button
                      className="block underline font-medium"
                      onClick={() => run({ action: "withdraw" })}
                    >
                      Withdraw quote
                    </button>
                  </>
                )
              ) : bill.source === "manual" ? (
                <p>
                  Confirm the current fare in the courier app. Book there, then
                  add the tracking details below. Only mark with carrier after
                  collection.
                </p>
              ) : booking === "booked" ? (
                <p>
                  Pickup confirmed
                  {cost != null ? " · Wallet charge " + walletPrice(cost) : ""}.
                  Update tracking below when the parcel is collected.
                </p>
              ) : (
                <>
                  {locked ||
                  expired ||
                  !api ||
                  batch?.mode !== mode ||
                  !selected ? (
                    <p className="font-semibold text-amber-800 dark:text-amber-200">
                      {locked
                        ? "Check Shipbubble orders and wallet. This order may already have a booking."
                        : "Automatic booking unavailable. Check the latest fare and arrange pickup manually."}{" "}
                      Avoid a second debit.
                    </p>
                  ) : (
                    <form
                      className="space-y-3"
                      onSubmit={(event) => {
                        event.preventDefault();
                        run({ action: "book", approved: true, fee: bill.fee });
                      }}
                    >
                      <label className="flex gap-3 items-start">
                        <input type="checkbox" required className="mt-1" />I
                        checked the addresses, date and parcel. Book{" "}
                        {bill.carrier} using the {mode} Shipbubble wallet at the
                        selected rate.
                      </label>
                      <button className={primary}>
                        Book pickup · {walletPrice(selected.cost)}
                      </button>
                    </form>
                  )}
                  <details>
                    <summary className="cursor-pointer underline">
                      Already booked in Shipbubble?
                    </summary>
                    <form
                      className="space-y-3 pt-3"
                      onSubmit={(event) => {
                        event.preventDefault();
                        run({
                          action: "resolve",
                          confirmed: true,
                          code: new FormData(event.currentTarget).get("code"),
                        });
                      }}
                    >
                      <label className="block">
                        Confirmed booking ID
                        <input
                          name="code"
                          required
                          minLength={3}
                          maxLength={100}
                          className={field}
                        />
                      </label>
                      <label className="flex gap-3 items-start">
                        <input type="checkbox" required className="mt-1" />I
                        verified this booking and wallet debit. Disable further
                        API bookings for this order.
                      </label>
                      <button className={primary}>
                        Record existing booking
                      </button>
                    </form>
                  </details>
                </>
              )}
            </>
          ) : (
            <>
              {api ? (
                <form
                  key={rev}
                  onChange={() => setEditedRates(rev)}
                  className="space-y-3"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const data = new FormData(event.currentTarget);
                    run({
                      action: "compare",
                      parcel: {
                        date: data.get("date"),
                        kg: Number(data.get("kg")),
                        length: Number(data.get("length")),
                        width: Number(data.get("width")),
                        height: Number(data.get("height")),
                      },
                    });
                  }}
                >
                  <p>
                    Shipbubble · {mode}. Measure the sealed parcel, including
                    packaging.
                  </p>
                  <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
                    {(["kg", "length", "width", "height"] as const).map(
                      (name, i) => (
                        <label key={name}>
                          {
                            [
                              "Weight (kg)",
                              "Length (cm)",
                              "Width (cm)",
                              "Height (cm)",
                            ][i]
                          }
                          <input
                            name={name}
                            type="number"
                            required
                            min={0.01}
                            max={i ? 300 : 100}
                            step="0.01"
                            defaultValue={batch?.parcel[name]}
                            className={field}
                          />
                        </label>
                      ),
                    )}
                  </div>
                  <label className="block max-w-xs">
                    Pickup date in Lagos
                    <input
                      type="date"
                      required
                      name="date"
                      className={field}
                      min={dates.min}
                      max={dates.max}
                      defaultValue={
                        batch?.parcel.date && batch.parcel.date >= dates.min
                          ? batch.parcel.date
                          : dates.min
                      }
                    />
                  </label>
                  <button className={primary}>Compare pickup rates</button>
                </form>
              ) : (
                <p>
                  Shipbubble · {mode}. Use a confirmed app fare below or
                  complete setup in Delivery &amp; payments.
                </p>
              )}
              {api && batch && batch.mode === mode && editedRates !== rev && (
                <div className="border-y py-3 space-y-3">
                  <p className="font-medium">
                    Check the route before posting a quote
                  </p>
                  <ParcelSummary batch={batch} />
                  {batch.offers.map((option, index) => (
                    <div
                      key={index}
                      className="flex flex-wrap gap-3 items-center justify-between border-t pt-3"
                    >
                      <div>
                        <strong>{option.carrier}</strong>
                        <p>
                          {[
                            option.pickup && "Pickup " + option.pickup,
                            option.eta && "Delivery " + option.eta,
                            "Wallet " + walletPrice(option.cost),
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={expired}
                        className={primary}
                        onClick={() => run({ action: "offer", index })}
                      >
                        {expired
                          ? "Expired"
                          : "Offer " + formatPrice(option.fee)}
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <form
                className="border-t pt-4 space-y-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  const data = new FormData(event.currentTarget);
                  run({
                    action: "manual",
                    carrier: data.get("carrier"),
                    fee: Number(data.get("fee")),
                    eta: data.get("eta"),
                  });
                }}
              >
                <h3 className="font-semibold">Use a fare from a courier</h3>
                <p>
                  Check the current price for this route in the app first. This
                  only posts the fee to My orders. Book the ride yourself after
                  payment.
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <label>
                    Courier
                    <select name="carrier" required className={field}>
                      {riderServices.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Agreed fee (₦)
                    <input
                      required
                      type="number"
                      min={1}
                      max={5000000}
                      step={1}
                      name="fee"
                      className={field}
                    />
                  </label>
                  <label>
                    Estimated delivery
                    <input
                      name="eta"
                      required
                      maxLength={110}
                      placeholder="Today, 2–4 pm"
                      className={field}
                    />
                  </label>
                </div>
                <button className={primary}>Post 15-minute quote</button>
              </form>
            </>
          )}
        </fieldset>
      )}
      <div aria-live="polite">
        {busy
          ? "Checking delivery…"
          : message && (
              <p
                className={
                  message.ok
                    ? "font-medium text-emerald-800 dark:text-emerald-300"
                    : "font-semibold text-amber-800 dark:text-amber-200"
                }
              >
                {message.message}
              </p>
            )}
      </div>
    </section>
  );
}
