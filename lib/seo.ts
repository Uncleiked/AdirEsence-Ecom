import type { Metadata } from "next";

export const SITE_NAME = "AdirEssence";
export const SITE_DESCRIPTION =
  "Shop Nigerian Adire clothing at Adire Essence. Explore tie-dye shirts, trousers, skirts, gowns, matching sets and ties. Check sizing and delivery before payment.";

export function siteUrl(path = "/"): string {
  // The apex is a permanent redirect. Send crawlers straight to the final
  // storefront host even if an older deployment still sets the apex URL.
  const base = new URL(
    process.env.NEXT_PUBLIC_BASE_URL || "https://www.adiressence.store",
  );
  if (base.hostname === "adiressence.store")
    base.hostname = "www.adiressence.store";
  return new URL(path, base.origin).toString();
}

export function pageMetadata(
  title: string,
  description: string,
  path: string,
): Metadata {
  return {
    title,
    description,
    alternates: { canonical: siteUrl(path) },
    openGraph: {
      title: `${title} | ${SITE_NAME}`,
      description,
      url: siteUrl(path),
      type: "website",
      siteName: SITE_NAME,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export function structuredData(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
