import type { Metadata } from "next";

export const SITE_NAME = "AdirEssence";
export const SITE_DESCRIPTION =
  "Wear your culture. Explore AdirEssence's Adire shirts, jorts, trousers, skirts and matching sets. Heritage patterns, made part of your everyday.";

export function siteUrl(path = "/"): string {
  const base = process.env.NEXT_PUBLIC_BASE_URL || "https://adiressence.store";
  return new URL(path, base).toString();
}

export function pageMetadata(
  title: string,
  description: string,
  path: string,
): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: `${title} | ${SITE_NAME}`,
      description,
      url: path,
      type: "website",
      siteName: SITE_NAME,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export function structuredData(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
