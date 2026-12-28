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
  return (
    <CheckoutClient
      courier={await courierCheckout()}
      routes={Boolean(process.env.GOOGLE_ROUTES_API_KEY)}
      areas={(await getRates()).config.areas.map((a) => a.area).sort()}
      testMode={
        process.env.PAYSTACK_SECRET_KEY?.startsWith("sk_test_") ?? false
      }
    />
  );
}
