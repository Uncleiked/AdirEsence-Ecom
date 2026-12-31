import Link from "next/link";
import { optionalContent } from "@/sanity/lib/live";
import { SITE_SETTINGS_QUERY } from "@/lib/sanity/queries/landing";
import { MotionLink } from "@/components/storefront/MotionLink";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata(
  "Contact us",
  "Get in touch with AdirEssence for help with product details, sizing, shipping or an existing order.",
  "/contact",
);
export default async function ContactPage() {
  const { data: settings } = await optionalContent({ query: SITE_SETTINGS_QUERY });
  const instagram = settings?.socialLinks?.instagram;
  return (
    <div className="sf-width">
      <section className="sf-page-hero">
        <h1 className="sf-display">
          Let’s talk
          <br />
          Adire.
        </h1>
        <p>
          A question about a piece, the right fit or an order? We’re here to
          help. For an existing order, include your order number so we can find
          it.
        </p>
      </section>
      <div className="sf-contact-grid">
        <div>
          {settings?.contactEmail && (
            <div className="sf-contact-option">
              <h2>Write to us</h2>
              <p>For product questions and customer care.</p>
              <a
                href={`mailto:${settings.contactEmail}`}
                className="sf-link break-all"
              >
                {settings.contactEmail}
              </a>
            </div>
          )}
          {instagram && (
            <div className="sf-contact-option">
              <h2>Find us on Instagram</h2>
              <p>Explore the pieces and get in touch with our team.</p>
              <MotionLink
                href={instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="sf-button"
              >
                Visit our Instagram
              </MotionLink>
            </div>
          )}
          {settings?.whatsappUrl && (
            <div className="sf-contact-option">
              <h2>Talk on WhatsApp</h2>
              <p>Ask about a piece or get help with your order.</p>
              <MotionLink
                href={settings.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sf-link"
              >
                Open WhatsApp
              </MotionLink>
            </div>
          )}
          {!instagram && !settings?.contactEmail && !settings?.whatsappUrl && (
            <div className="sf-contact-option">
              <h2>Customer care</h2>
              <p>
                Contact information is being updated. Please check back before
                placing an order that needs assistance.
              </p>
            </div>
          )}
        </div>
        <div>
          <div className="sf-contact-option">
            <h2>Before choosing your piece</h2>
            <p>
              Our size guide explains the measurements for each kind of garment.
            </p>
            <Link href="/size-guide" className="sf-link">
              Find your fit
            </Link>
          </div>
          <div className="sf-contact-option">
            <h2>Already ordered?</h2>
            <p>Sign in to see your order, selected sizes and current status.</p>
            <Link href="/shop/orders" prefetch={false} className="sf-link">
              View my orders
            </Link>
          </div>
          <div className="sf-contact-option">
            <h2>Delivery or returns</h2>
            <p>
              Check delivery information and how to request help with a return.
            </p>
            <Link href="/shipping-returns" className="sf-link">
              Shipping & returns
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
