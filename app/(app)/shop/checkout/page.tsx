import { unstable_rethrow } from "next/navigation";
import { CatalogueUnavailable } from "@/components/storefront/CatalogueUnavailable";
import { atDispatch } from "@/lib/commerce/delivery-mode";
import { courierCheckout } from "@/lib/commerce/terminal";
import { getRates } from "@/lib/commerce/quotes";
import { CheckoutClient } from "./CheckoutClient";
export const metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
  description: "Complete your purchase",
};

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const deferred = atDispatch();
  const signal = AbortSignal.timeout(5000);
  const options = await Promise.all([
    deferred ? false : courierCheckout(signal),
    getRates(signal),
  ]).catch((error: unknown) => {
    unstable_rethrow(error);
    console.warn("Checkout delivery options unavailable.");
    return null;
  });
  if (!options) return <CatalogueUnavailable checkout />;
  const [courier, rates] = options;
  return (
    <CheckoutClient
      courier={courier}
      deferred={deferred}
      routes={Boolean(process.env.GOOGLE_ROUTES_API_KEY)}
      areas={rates.config.areas.map((a) => a.area).sort()}
      testMode={
        process.env.PAYSTACK_SECRET_KEY?.startsWith("sk_test_") ?? false
      }
    />
  );
}
