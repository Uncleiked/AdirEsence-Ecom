"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { panel, primary, field, Revision } from "./Operations";
import { riderLink } from "@/lib/actions/rider";
import { setTracking } from "@/lib/actions/operations";
import {
  type Step,
  type Timeline,
  dispatchOptions,
  currentStep,
  labels,
} from "@/lib/commerce/tracking";
export function DispatchControls({
  order,
  expires,
}: {
  order: Omit<Timeline, "items"> & { _id: string; _rev: string };
  expires?: number;
}) {
  const [link, setLink] = useState("");
  const [message, report] = useState("");
  const [busy, start] = useTransition();
  const router = useRouter();
  const current = currentStep(order),
    options = dispatchOptions(order);
  const [stage, select] = useState<Step>(current);
  const handover =
    order.deliveryChoice === "rider" &&
    current === "packed" &&
    stage === "shipped";
  const confirm =
    stage !== current &&
    (stage === "cancelled" ||
      stage === "delivered" ||
      current === "inventory_issue");
  function changeLink(revoke: boolean) {
    start(async () => {
      try {
        const key = await riderLink(order._id, revoke);
        setLink(key ? location.origin + "/rider#" + key : "");
        report(
          key
            ? "Send this link privately to the assigned rider."
            : "Access revoked.",
        );
        router.refresh();
      } catch {
        report("Couldn’t change access. Check the order and retry.");
      }
    });
  }
  if (!options.length) return null;
  return (
    <div className={panel}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          start(async () => {
            try {
              await setTracking(data);
              report(
                handover
                  ? "Code verified. Rider collection recorded."
                  : "Tracking saved.",
              );
            } catch {
              report(
                handover
                  ? "Handover unconfirmed. Keep the parcel and check the code and latest rider details."
                  : "Check the fields or reload to get the latest order.",
              );
            }
          });
        }}
      >
        <Revision row={order} />
        <div>
          <h2 className="text-lg font-semibold">Update delivery</h2>
          <p className="text-sm text-muted-foreground">
            The customer sees these details. Tailors update custom work in the{" "}
            <a href="/tailors" className="underline">
              tailoring queue
            </a>{" "}
            before packing.
          </p>
        </div>
        <div className="grid gap-4 text-sm sm:grid-cols-2">
          <label>
            Order stage
            <select
              name="stage"
              className={field}
              value={stage}
              onChange={(e) => select(e.target.value as Step)}
            >
              {options.map((s) => (
                <option key={s} value={s}>
                  {labels[s]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Expected delivery date
            <input
              type="date"
              className={field}
              name="date"
              defaultValue={order.estimatedDate || ""}
            />
          </label>
          <label>
            Courier name
            <input
              className={field}
              name="courierName"
              readOnly={handover}
              maxLength={80}
              defaultValue={order.courierName || ""}
            />
          </label>
          <label>
            Tracking number
            <input
              className={field}
              name="trackingCode"
              maxLength={100}
              defaultValue={order.trackingCode || ""}
            />
          </label>
          <label className="sm:col-span-2">
            Courier tracking link
            <input
              className={field}
              type="url"
              pattern="https://.+"
              name="trackingUrl"
              placeholder="https://"
              maxLength={600}
              defaultValue={order.trackingUrl || ""}
            />
          </label>
          <label className="sm:col-span-2">
            Message to customer
            <textarea
              rows={2}
              className={field}
              name="publicNote"
              maxLength={260}
              defaultValue={order.publicNote || ""}
            />
          </label>
        </div>
        {handover && (
          <label className="block text-sm font-semibold">
            Rider’s collection code
            <input
              name="pickupCode"
              required
              autoComplete="off"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              className={field}
            />
            <span className="text-xs font-normal">
              Ask the assigned rider for the six digits. Release the parcel only
              after verification succeeds.
            </span>
          </label>
        )}
        {confirm && (
          <label className="flex items-center gap-2 text-sm">
            <input key={stage} required type="checkbox" name="confirmed" />
            {stage === "cancelled"
              ? "Close this order. Refunds and restocking are handled separately."
              : stage === "delivered"
                ? "The customer has received the package."
                : "I’ve reserved and adjusted stock manually."}
          </label>
        )}
        <button disabled={busy} className={primary}>
          {handover ? "Verify code and confirm collection" : "Save tracking"}
        </button>
      </form>
      {order.status === "shipped" && (
        <div className="space-y-3 border-t pt-4 text-sm">
          <h3 className="font-semibold">Private rider link</h3>
          <p>
            Valid for 8 hours for this delivery only. Riders can share their ETA
            or proximity. Creating a new link invalidates the old one.
          </p>
          {expires && (
            <p>
              Active until{" "}
              {new Date(expires).toLocaleString("en-GB", {
                timeZone: "Africa/Lagos",
              })}{" "}
              WAT
            </p>
          )}
          <div className="flex flex-wrap gap-4">
            <button
              type="button"
              className={primary}
              disabled={busy}
              onClick={() => changeLink(false)}
            >
              {expires ? "Replace link" : "Create link"}
            </button>
            {(expires || link) && (
              <button
                type="button"
                className="text-rose-700 underline"
                disabled={busy}
                onClick={() => changeLink(true)}
              >
                Revoke access
              </button>
            )}
          </div>
          {link && (
            <div className="flex gap-3">
              <input
                readOnly
                className={field}
                aria-label="Private rider link"
                onFocus={(e) => e.target.select()}
                value={link}
              />
              <button
                type="button"
                className="underline"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(link);
                    report("Copied.");
                  } catch {
                    report("Select and copy the link manually.");
                  }
                }}
              >
                Copy
              </button>
            </div>
          )}
        </div>
      )}
      <p className="text-sm" role="status">
        {message}
      </p>
    </div>
  );
}
