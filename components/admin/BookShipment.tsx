"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { arrangeCourier, syncCourier } from "@/lib/actions/terminal";
import { formatPrice } from "@/lib/utils";
import { panel, primary } from "./Operations";
import type { Offer } from "@/lib/commerce/terminal-rates";
type Preview = Pick<
  Offer,
  "service" | "fee" | "carrier" | "description" | "transit"
>;
export function BookShipment({
  id,
  rev,
  shipment,
  state,
  packed,
  paid,
  cost,
  mode,
  service,
}: {
  id: string;
  rev: string;
  shipment?: string;
  state?: string;
  packed: boolean;
  paid: number;
  cost?: number;
  mode?: string;
  service: string;
}) {
  const [msg, note] = useState("");
  const [preview, set] = useState<Preview>();
  const [pending, start] = useTransition();
  const router = useRouter();
  function run(confirm?: Preview) {
    start(async () => {
      try {
        if (shipment) {
          const reply = await syncCourier(id);
          note(reply.message);
          router.refresh();
          return;
        }
        const r = await arrangeCourier(
          id,
          rev,
          confirm
            ? { service: confirm.service, fee: confirm.fee, approved: true }
            : undefined,
        );
        note(r.message);
        set(r.preview);
        if (!r.preview) router.refresh();
      } catch {
        note("Check the courier settings and reload before trying again.");
      }
    });
  }
  return (
    <section className={panel + " border-emerald-700/40"}>
      <div className="flex flex-wrap justify-between items-center gap-2">
        <h2 className="text-lg font-semibold">
          Terminal Africa · {mode === "live" ? "Live" : "Sandbox"}
        </h2>
        <a
          href="https://dashboard.terminal.africa"
          target="_blank"
          rel="noreferrer"
          className="text-sm underline"
        >
          Open courier dashboard
        </a>
      </div>
      {shipment ? (
        <>
          <p className="text-sm break-words">
            Shipment <strong>{shipment}</strong> · {state}{" "}
            {cost != null && " · " + formatPrice(cost)}
          </p>
          {[
            "booking",
            "draft",
            "cancelled",
            "pickup_issue",
            "failed",
            "returned",
          ].includes(state || "") && (
            <p className="text-sm text-amber-800 dark:text-amber-200">
              Action needed. Check this exact shipment in Terminal before
              arranging collection. A priority pickup issue may require hub
              drop-off. Avoid a second booking.
            </p>
          )}
          <button
            type="button"
            disabled={pending}
            className={primary}
            onClick={() => run()}
          >
            Sync shipment
          </button>
        </>
      ) : packed ? (
        <>
          <p className="text-sm">
            Customer paid {formatPrice(paid)} for delivery. Check the package
            weight, address and customs details before arranging pickup.
          </p>
          {preview ? (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                run(preview);
              }}
            >
              <div className="border-y py-3 text-sm space-y-1">
                <strong className="block text-lg">
                  {preview.carrier} · {formatPrice(preview.fee)}
                </strong>
                <p>
                  {preview.description} · {preview.transit}
                </p>
                {preview.service !== service && (
                  <p className="font-semibold">
                    The selected service has changed. Confirm with the customer
                    before switching.
                  </p>
                )}
                {preview.fee !== paid && (
                  <p className="font-semibold">
                    The store pays {formatPrice(Math.abs(preview.fee - paid))}{" "}
                    {preview.fee > paid ? "more" : "less"} than collected.
                    Customer payments stay unchanged.
                  </p>
                )}
              </div>
              <label className="flex gap-2 items-start text-sm">
                <input
                  className="mt-1"
                  type="checkbox"
                  required
                  key={preview.service + preview.fee}
                />
                I approve this{" "}
                {mode === "live" ? "wallet charge" : "test booking"} and confirm
                the parcel is ready. Recipient pays import duties where
                applicable.
              </label>
              <button disabled={pending} className={primary}>
                Book pickup · {formatPrice(preview.fee)}
              </button>
            </form>
          ) : (
            <button
              disabled={pending}
              className={primary}
              onClick={() => run()}
            >
              Check pickup price
            </button>
          )}
        </>
      ) : (
        <p className="text-sm">
          Booking opens at Awaiting pickup, once the whole order is packed.
        </p>
      )}
      <p role="status" className="text-sm font-medium">
        {pending ? "Contacting Terminal…" : msg}
      </p>
    </section>
  );
}
