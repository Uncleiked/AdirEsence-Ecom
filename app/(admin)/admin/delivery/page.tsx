import { atDispatch } from "@/lib/commerce/delivery-mode";
import { shipbubbleStatus } from "@/lib/commerce/shipbubble";
import { TerminalPanel } from "@/components/admin/TerminalPanel";
import {
  terminalMode,
  terminalReady,
  shippingSettings,
} from "@/lib/commerce/terminal";
import { requireAdminAccess } from "@/sanity/lib/auth";
import { getRates } from "@/lib/commerce/quotes";
import { Ops, panel } from "@/components/admin/Operations";
import { RateEditor } from "./RateEditor";
export default async function Delivery() {
  await requireAdminAccess();
  const rates = await getRates();
  const deferred = atDispatch();
  const mode = terminalMode();
  const profile =
    !deferred && (mode === "live" || mode === "sandbox")
      ? await shippingSettings()
      : null;
  const key = process.env.PAYSTACK_SECRET_KEY || "";
  return (
    <Ops
      title="Delivery & payments"
      copy="Review checkout, courier collection and preparation times. All customer prices are in naira."
    >
      <div className={panel}>
        <div className="flex flex-wrap gap-x-8 gap-y-2 font-semibold">
          <span>
            Paystack ·{" "}
            {key.startsWith("sk_live_")
              ? "Live key"
              : key.startsWith("sk_test_")
                ? "Test key"
                : "Key missing"}
          </span>
          <span>
            {deferred
              ? "Delivery arranged after packing"
              : profile?.enabled
                ? "Courier quotes active"
                : process.env.GOOGLE_ROUTES_API_KEY
                  ? "Google Routes configured"
                  : "Lagos area estimates"}
          </span>
        </div>
        <p>
          {deferred
            ? "Customers pay for clothes first. When packed, they can review your quote or arrange and pay their own rider in My orders."
            : "Customers pay the product subtotal plus delivery."}{" "}
          The store covers processing fees. Paystack confirms each charge before
          fulfilment. Use the Paystack dashboard to enable Bank for OPay, check
          international card approval and set your webhook to{" "}
          <code className="break-all">/webhook/paystack</code> on your HTTPS
          store domain. Key status alone does not verify these settings.
        </p>
      </div>
      {deferred ? (
        <section className={panel}>
          <h2 className="text-lg font-semibold">
            Shipbubble · {shipbubbleStatus()}
          </h2>
          <p>
            In Orders, finish tailoring and mark the parcel packed. Compare
            pickup rates or enter a fare from Bolt Send, inDrive, GIG Logistics
            or Speedaf. Post one fee, alert your customer and wait for Paystack
            confirmation before booking. If the buyer books a rider, send
            collection details instead and verify the code at handover.
          </p>
          <p>
            To connect Shipbubble, enable API access and set the server API key
            plus pickup name, email, phone and address. Match test or live mode
            to Paystack.{" "}
            <a
              href="https://app.shipbubble.com/"
              className="underline"
              target="_blank"
              rel="noreferrer"
            >
              Open Shipbubble
            </a>
            .
          </p>
          <p>
            Terminal Africa is paused for new orders. Only preparation times and
            Lagos planning estimates below apply. Other rates are retained for
            legacy checkout.
          </p>
        </section>
      ) : (
        <>
          <TerminalPanel
            key={profile?.rev || mode}
            mode={mode}
            ready={terminalReady()}
            profile={profile}
          />
          <p className="text-sm">
            {mode === "invalid"
              ? "Correct TERMINAL_MODE before accepting orders."
              : profile?.enabled
                ? "Terminal Africa replaces the store rates below. Unavailable routes pause payment."
                : "Store rates are active."}{" "}
            Preparation times apply to both methods.
          </p>
        </>
      )}
      <RateEditor {...rates} />
    </Ops>
  );
}
