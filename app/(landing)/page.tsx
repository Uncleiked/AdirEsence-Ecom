import { sanityFetch } from "@/sanity/lib/live";
import { STOREFRONT_QUERY } from "@/lib/sanity/queries/storefront";
import { StorefrontHome } from "@/components/blocks/StorefrontHome";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  siteUrl,
  structuredData,
} from "@/lib/seo";

export default async function LandingPage() {
  const { data } = await sanityFetch({ query: STOREFRONT_QUERY });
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
                description: SITE_DESCRIPTION,
              },
              {
                "@type": "WebSite",
                "@id": siteUrl("/#website"),
                name: SITE_NAME,
                url: siteUrl(),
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
