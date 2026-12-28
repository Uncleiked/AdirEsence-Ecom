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
  const mode = terminalMode();
  const profile =
    mode === "live" || mode === "sandbox" ? await shippingSettings() : null;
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
            {profile?.enabled
              ? "Courier quotes active"
              : process.env.GOOGLE_ROUTES_API_KEY
                ? "Google Routes configured"
                : "Lagos area estimates"}
          </span>
        </div>
        <p>
          Customers pay the product subtotal plus delivery. The store covers
          processing fees. Paystack confirms each charge before fulfilment. Use
          the Paystack dashboard to enable Bank for OPay, check international
          card approval and set your webhook to{" "}
          <code className="break-all">/webhook/paystack</code> on your HTTPS
          store domain. Key status alone does not verify these settings.
        </p>
      </div>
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
      <RateEditor {...rates} />
    </Ops>
  );
}
