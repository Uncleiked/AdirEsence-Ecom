import { requireAdminAccess } from "@/sanity/lib/auth";
import { getRates } from "@/lib/commerce/quotes";
import { Ops, panel } from "@/components/admin/Operations";
import { RateEditor } from "./RateEditor";
export default async function Delivery() {
  await requireAdminAccess();
  const rates = await getRates();
  const key = process.env.PAYSTACK_SECRET_KEY || "";
  return (
    <Ops
      title="Delivery & payments"
      copy="Fees are in naira. Lagos uses the base plus each started kilometre. Other addresses use the most specific saved state or country rate."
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
            {process.env.GOOGLE_ROUTES_API_KEY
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
      <RateEditor {...rates} />
    </Ops>
  );
}
