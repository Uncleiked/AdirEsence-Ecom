import Link from "next/link";
import { optionalContent } from "@/sanity/lib/live";
import { CUSTOMER_CARE_PAGE_QUERY } from "@/lib/sanity/queries/storefront";
import { TrafficPreference } from "./TrafficPreference";
import { FitChart } from "./SizeGuide";
import { ProductAccordion } from "@/components/storefront/ProductAccordion";
import { MotionLink } from "@/components/storefront/MotionLink";
import { pageMetadata } from "@/lib/seo";

export async function careMetadata(
  page: string,
  title: string,
  description: string,
) {
  const { data } = await optionalContent({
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
  "faq" | "shipping-returns" | "size-guide" | "privacy" | "terms";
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
        body: "Tops come in the listed sizes. Accessories are one size. Choose S to 5XL and give your height in centimetres for trousers, gowns, jumpsuits and sets. For other bottoms, height is optional on ready stock.",
      },
      {
        heading: "Can I order the same piece in different sizes?",
        body: "Yes. Add the piece once with the first size and any requested height, then choose the next size and add it again. Each version appears as a separate item in your bag and order.",
      },
      {
        heading: "How do I pay?",
        body: "Prices are shown in Nigerian naira. Sign in at checkout, enter your delivery details and continue to Paystack to complete your payment. If checkout shows separate delivery, pay for the pieces first and choose delivery in My orders when packed.",
      },
      {
        heading: "Where can I see my order?",
        body: "Sign in with the account you used at checkout and open My orders. Open an order for your fit details, expected arrival, packing or tailoring progress, courier link and any updates from your rider.",
      },
      {
        heading: "How is delivery calculated?",
        body: "Delivery depends on the parcel and destination. If billed separately, any area estimate is for planning only. Once packed, you can pay our quote in My orders or book and pay a courier directly.",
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
        body: "Checkout shows whether you pay delivery now or separately. For separate delivery, open My orders when your parcel is ready. Pay our quote with Paystack or select your own rider. For your own rider, wait for pickup instructions, book in your courier app, then register the rider and share the collection code only with them. For a time-sensitive order, contact us before purchasing to confirm delivery arrangements.",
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
    sections: [],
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
        body: "Review the photographs, product details and fit notes before ordering. Choose a letter size for tops and bottoms. Check the size and measurements again in your bag.",
      },
      {
        heading: "Prices and checkout",
        body: "Prices are in Nigerian naira. Checkout shows the amount due today and whether delivery is separate. If it is, choose a store quote or arrange and pay your own courier in My orders.",
      },
      {
        heading: "Order assistance and returns",
        body: "Use your order number when contacting customer care. Ask the team to confirm the applicable terms before sending back a piece or requesting an order change.",
      },
    ],
  },
};

export async function CustomerCarePage({ page }: { page: CarePage }) {
  const { data: content } = await optionalContent({
    query: CUSTOMER_CARE_PAGE_QUERY,
    params: { page },
  });
  const fallback = defaults[page];
  const sections = content?.sections?.filter((s) => s.heading && s.body) || [];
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
          <div className="mb-10">
            <FitChart />
          </div>
        )}
        {page === "privacy" && (
          <>
            <h2 className="mb-2 text-xl">Store visits</h2>
            <p className="mb-3">
              We count visits, clicks, product views and bag additions. Your
              browser stores a random ID that changes daily and the date of its
              previous visit. These help us count returning browsers. We record
              the previous date, a broad referral source and whether your
              browser reports a signed-in visit. This counter sends no name,
              account ID or referring URL. Only aggregate trends and product
              details are used for AI analysis.
            </p>
            <TrafficPreference />
            <p className="mb-6">
              We share delivery locations with our routing service when
              calculating a route. For courier delivery we share the address and
              parcel and contact details with our selected delivery service,
              which may include Shipbubble, Bolt Send, inDrive or Terminal
              Africa, for rates and collection. Assigned tailors see garment and
              fit details for custom work. If you opt in at checkout, we store a
              rounded drop-off location to compare with rider updates. We show
              approximate distance, and remove the pin from the order when it
              closes.
            </p>
          </>
        )}
        {page === "shipping-returns" && (
          <div className="mb-8 space-y-3">
            <h2 className="text-xl">Delivery from Ifako-Gbagada, Lagos</h2>
            <p>
              We ship to supported destinations across Africa. International
              deliveries may incur duties or local fees on arrival. Check your
              address at checkout. For Lagos, enter your exact neighbourhood.
              Contact us if your area needs a confirmed rate. When delivery is
              billed separately, preparation times exclude transit. Orders with
              any tailored piece ship together after tailoring. Allow 5–7
              working days for sewing, or 7–10 and occasionally up to 14 in busy
              periods. Check the current window at checkout.
            </p>
            <p>
              Each design uses one fabric. Available dyes vary, and some pieces
              come only in the mix shown. Corsets, trousers, gowns, jumpsuits
              and sets are made to order and need your height. Shirts come in
              the colours and sizes shown in stock. Accessories are one size.
            </p>
          </div>
        )}
        {(page !== "size-guide" && sections.length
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
