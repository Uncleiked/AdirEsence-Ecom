import Link from "next/link";
import { MotionLink } from "@/components/storefront/MotionLink";
import { BrandMark } from "@/components/storefront/BrandMark";
import { brandName } from "@/lib/storefront";
import type { SITE_SETTINGS_QUERY_RESULT } from "@/sanity.types";
export function LandingFooter({
  settings,
}: {
  settings: SITE_SETTINGS_QUERY_RESULT;
}) {
  const name = brandName(settings?.siteName);
  const social = settings?.socialLinks;
  const socialLinks = [
    { name: "Instagram", url: social?.instagram },
    { name: "TikTok", url: social?.tiktok },
    { name: "Facebook", url: social?.facebook },
    { name: "Pinterest", url: social?.pinterest },
  ].filter((s) => s.url);
  return (
    <footer className="sf-footer">
      <div className="sf-width">
        <div className="sf-footer-top">
          <div className="sf-footer-brand">
            <Link href="/" className="sf-logo" aria-label={`${name} home`}>
              <BrandMark />
            </Link>
            <p>
              Rooted in heritage. Open to expression. Adire pieces for the way
              you move through the world.
            </p>
          </div>
          <div>
            <h2 className="sf-footer-heading">Explore</h2>
            <div className="sf-footer-links">
              <MotionLink href="/shop">The collection</MotionLink>
              <MotionLink href="/adire">Adire buying guide</MotionLink>
              <MotionLink href="/about">Our story</MotionLink>
              <MotionLink href="/wishlist">Saved pieces</MotionLink>
              <MotionLink href="/shop/orders">My orders</MotionLink>
            </div>
          </div>
          <div>
            <h2 className="sf-footer-heading">Here to help</h2>
            <div className="sf-footer-links">
              <MotionLink href="/size-guide">Size guide</MotionLink>
              <MotionLink href="/shipping-returns">
                Shipping & returns
              </MotionLink>
              <MotionLink href="/faq">Your questions</MotionLink>
              <MotionLink href="/contact">Contact us</MotionLink>
            </div>
          </div>
          <div className="sf-footer-social">
            <h2 className="sf-footer-heading">Stay in the pattern</h2>
            <div className="sf-footer-links">
              {socialLinks.map((s) => (
                <MotionLink
                  key={s.name}
                  href={s.url!}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {s.name}
                </MotionLink>
              ))}
              {settings?.contactEmail && (
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="break-all"
                >
                  {settings.contactEmail}
                </a>
              )}
              {socialLinks.length === 0 && (
                <MotionLink href="/contact">Get in touch</MotionLink>
              )}
            </div>
          </div>
        </div>
        <div className="sf-footer-wordmark" aria-hidden="true">
          AdirEssence
        </div>
        <div className="sf-footer-bottom">
          <p>
            © {new Date().getFullYear()} {name}
          </p>
          <div className="flex flex-wrap gap-5">
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            {settings?.footerLinks
              ?.filter(
                (l) =>
                  l.title && l.url && !["/privacy", "/terms"].includes(l.url),
              )
              .map((l) => (
                <Link key={`${l.title}-${l.url}`} href={l.url!}>
                  {l.title}
                </Link>
              ))}
            <span>Nigeria · NGN ₦</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
