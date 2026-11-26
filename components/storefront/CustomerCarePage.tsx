import Link from "next/link";
import { sanityFetch } from "@/sanity/lib/live";
import { CUSTOMER_CARE_PAGE_QUERY } from "@/lib/sanity/queries/storefront";
import { SITE_SETTINGS_QUERY } from "@/lib/sanity/queries/landing";
import { ProductAccordion } from "@/components/storefront/ProductAccordion";
import { MotionLink } from "@/components/storefront/MotionLink";
import { formatPrice } from "@/lib/utils";
import { pageMetadata } from "@/lib/seo";

export async function careMetadata(
  page: string,
  title: string,
  description: string,
) {
  const { data } = await sanityFetch({
    query: CUSTOMER_CARE_PAGE_QUERY,
    params: { page },
  });
  return pageMetadata(
    data?.title || title,
    data?.seoDescription || description,
    `/${page}`,
  );
}

export type CarePage =
  | "faq"
  | "shipping-returns"
  | "size-guide"
  | "privacy"
  | "terms";
const defaults: Record<
  CarePage,
  {
    title: string;
    introduction: string;
    sections: { heading: string; body: string }[];
  }
> = {
  faq: {
    title: "A little help.",
    introduction:
      "From finding your fit to following your order, here are the things you might like to know.",
    sections: [
      {
        heading: "How do I choose a size?",
        body: "Choose a letter size for shirts, tops and matching sets. For trousers, jorts and skirts, choose a fit and enter your natural waist, hip / seat and the length requested on the product page. You can use inches or centimetres.",
      },
      {
        heading: "Can I order the same piece in different sizes?",
        body: "Yes. Add the piece once with the first size or set of measurements, then choose the next size and add it again. Each version appears as a separate item in your bag and order.",
      },
      {
        heading: "How do I pay?",
        body: "Prices are shown in Nigerian naira. Sign in at checkout, enter your delivery details and continue to Paystack to complete your payment. The final total includes the delivery charge for your address.",
      },
      {
        heading: "Where can I see my order?",
        body: "Sign in with the account you used at checkout and open My orders. Your order includes the pieces, sizes and measurements you selected.",
      },
      {
        heading: "How is delivery calculated?",
        body: "The delivery charge depends on your destination. You can see the charge and complete order total before continuing to payment.",
      },
      {
        heading: "How do I request a return or get help?",
        body: "Contact our team with your order number and the name of the piece. For returns, get in touch before sending the item back so the team can confirm the next steps.",
      },
    ],
  },
  "shipping-returns": {
    title: "Shipping & returns.",
    introduction:
      "The details that help your piece find its way to you. For a question about your own order, get in touch with the team.",
    sections: [
      {
        heading: "Delivery information",
        body: "Shipping is calculated at checkout from the delivery address you enter. Review the delivery fee and total before continuing to payment. For a time-sensitive order, contact us before purchasing to confirm delivery arrangements.",
      },
      {
        heading: "Following your order",
        body: "Sign in and visit My orders for the status of your order. If you need a delivery update, contact us with your order number.",
      },
      {
        heading: "Return requests",
        body: "Please contact us before returning a piece. Include your order number, the item and the reason for your request. Our team will confirm the applicable terms and next steps for that item before you send it back.",
      },
      {
        heading: "A question about fit?",
        body: "Check the size and fit information on the product page before ordering. Contact us if you need exact garment measurements or advice about choosing your size.",
      },
    ],
  },
  "size-guide": {
    title: "Find your fit.",
    introduction:
      "A good fit starts with the right measurements. Check the fit notes on each piece, and use the guide below when ordering.",
    sections: [
      {
        heading: "Shirts, tops & matching sets",
        body: "Choose one of the letter sizes shown on the product page. Available sizes are set for each piece. Select your size before adding it to your bag. If you need exact garment measurements, contact us before choosing.",
      },
      {
        heading: "Trousers",
        body: "Choose your fit, then enter your natural waist, hip / seat and inside-leg length. Measure the inside leg from the crotch down to the ankle.",
      },
      {
        heading: "Jorts & shorts",
        body: "Enter your natural waist, hip / seat and shorts inseam. Measure from the crotch down the inside seam to the hem you would like. Shorts use a shorter inseam than trousers.",
      },
      {
        heading: "Skirts",
        body: "Enter your natural waist, hip and skirt length. Measure the length from your natural waist down to your desired hem. Skirts do not use an inside-leg measurement.",
      },
      {
        heading: "Taking your measurements",
        body: "Use a soft measuring tape and keep it horizontal for waist and hip measurements. Measure your natural waist and the fullest part of your hips / seat. Select inches or centimetres before entering your values. Changing units clears the fields to prevent mixing units.",
      },
    ],
  },
  privacy: {
    title: "Your privacy.",
    introduction:
      "Your contact and delivery details are used to manage your account and fulfil your order. Contact our team for the current privacy notice or a question about your information.",
    sections: [
      {
        heading: "Accounts and orders",
        body: "Signing in gives you access to your orders. Checkout asks for contact and delivery information needed for your purchase. Your selected sizes and garment measurements are stored with the order.",
      },
      {
        heading: "Payments",
        body: "Payment is completed through Paystack. Follow the information provided on the payment page when choosing your payment method.",
      },
      {
        heading: "Preferences on this device",
        body: "The site remembers your theme, bag and saved pieces using your browser’s local storage. You can remove saved pieces or clear your browser’s site data to reset these preferences.",
      },
      {
        heading: "Questions about your information",
        body: "Contact our customer care team to ask about the information associated with your account or order and request the current privacy notice.",
      },
    ],
  },
  terms: {
    title: "Shopping with us.",
    introduction:
      "Review your piece, fit and order total before paying. Contact our team for the current terms that apply to your purchase.",
    sections: [
      {
        heading: "Product information and sizing",
        body: "Review the photographs, product details and fit notes before ordering. Choose a letter size for tops or enter the requested measurements for bottom wear. Check the size and measurements again in your bag.",
      },
      {
        heading: "Prices and checkout",
        body: "Prices are shown in Nigerian naira. Delivery is calculated from your address at checkout. The complete total is shown before payment, and availability is checked again when you continue to checkout.",
      },
      {
        heading: "Order assistance and returns",
        body: "Use your order number when contacting customer care. Ask the team to confirm the applicable terms before sending back a piece or requesting an order change.",
      },
    ],
  },
};

export async function CustomerCarePage({ page }: { page: CarePage }) {
  const [{ data: content }, { data: settings }] = await Promise.all([
    sanityFetch({ query: CUSTOMER_CARE_PAGE_QUERY, params: { page } }),
    sanityFetch({ query: SITE_SETTINGS_QUERY }),
  ]);
  const fallback = defaults[page];
  const sections = content?.sections?.filter((s) => s.heading && s.body) || [];
  const rows = [
    { label: "Lagos", price: settings?.shippingLagos },
    { label: "Rest of Nigeria", price: settings?.shippingRestOfNigeria },
    { label: "Other African countries", price: settings?.shippingAfrica },
    { label: "International", price: settings?.shippingInternational },
  ].filter((row) => typeof row.price === "number");
  return (
    <div className="sf-width pb-20">
      <section className="sf-page-hero">
        <h1 className="sf-display">{content?.title || fallback.title}</h1>
        <p>{content?.introduction || fallback.introduction}</p>
      </section>
      <nav className="sf-care-nav" aria-label="Customer care">
        <Link href="/faq" aria-current={page === "faq" ? "page" : undefined}>
          Your questions
        </Link>
        <Link
          href="/size-guide"
          aria-current={page === "size-guide" ? "page" : undefined}
        >
          Size guide
        </Link>
        <Link
          href="/shipping-returns"
          aria-current={page === "shipping-returns" ? "page" : undefined}
        >
          Shipping & returns
        </Link>
        <Link href="/contact">Contact us</Link>
      </nav>
      <div className="sf-reading">
        {page === "size-guide" && (
          <div className="mb-8">
            <h2 className="text-xl">
              Different pieces. The right measurements.
            </h2>
            <table className="sf-standard-table">
              <thead>
                <tr>
                  <th scope="col">Piece</th>
                  <th scope="col">What you select</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Shirts & tops</th>
                  <td>Available letter size</td>
                </tr>
                <tr>
                  <th scope="row">Trousers</th>
                  <td>Waist, hip / seat, inside leg</td>
                </tr>
                <tr>
                  <th scope="row">Jorts & shorts</th>
                  <td>Waist, hip / seat, shorts inseam</td>
                </tr>
                <tr>
                  <th scope="row">Skirts</th>
                  <td>Waist, hip, waist-to-hem length</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
        {page === "shipping-returns" && rows.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl">Current delivery charges</h2>
            <table className="sf-standard-table">
              <thead>
                <tr>
                  <th scope="col">Destination</th>
                  <th scope="col">Delivery fee</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    <td>{formatPrice(row.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="sf-size-help">
              Your final delivery fee is confirmed with your address at
              checkout.
            </p>
          </div>
        )}
        {(sections.length
          ? sections.map((section) => ({
              heading: section.heading!,
              body: section.body!,
            }))
          : fallback.sections
        ).map((section, i) => (
          <ProductAccordion
            key={section.heading}
            title={section.heading}
            defaultOpen={i === 0}
          >
            <p>{section.body}</p>
          </ProductAccordion>
        ))}
        <div className="mt-12">
          <h2 className="text-xl">A little more help?</h2>
          <p className="sf-body mt-3">
            Our team can help with a piece, a measurement or an existing order.
          </p>
          <MotionLink href="/contact" className="sf-button mt-5">
            Talk to us
          </MotionLink>
        </div>
      </div>
    </div>
  );
}
