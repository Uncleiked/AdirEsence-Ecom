import { pageMetadata } from "@/lib/seo";
import { CatalogueUnavailable } from "@/components/storefront/CatalogueUnavailable";
import { optionalContent } from "@/sanity/lib/live";
import { STOREFRONT_QUERY } from "@/lib/sanity/queries/storefront";
import { StorefrontHome } from "@/components/blocks/StorefrontHome";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  siteUrl,
  structuredData,
} from "@/lib/seo";

export const metadata = pageMetadata(
  "Nigerian Adire clothing and cultural wear",
  SITE_DESCRIPTION,
  "/",
);
export default async function LandingPage() {
  const { data } = await optionalContent({ query: STOREFRONT_QUERY });
  if (!data) return <CatalogueUnavailable />;
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: structuredData({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "Organization",
                "@id": siteUrl("/#organization"),
                name: SITE_NAME,
                url: siteUrl(),
                alternateName: "Adire Essence",
                logo: siteUrl("/brand/adiressence-logo-cutout.png"),
                description: SITE_DESCRIPTION,
              },
              {
                "@type": "WebSite",
                "@id": siteUrl("/#website"),
                name: SITE_NAME,
                url: siteUrl(),
                alternateName: "Adire Essence",
                publisher: { "@id": siteUrl("/#organization") },
                inLanguage: "en-NG",
              },
            ],
          }),
        }}
      />
      <StorefrontHome data={data} />
    </>
  );
}
