import { getRates } from "@/lib/commerce/quotes";
import { purchaseOptions } from "@/lib/customization/purchase";
import { purchaseSizing } from "@/lib/sizing/garment-sizing";
import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { sanityFetch } from "@/sanity/lib/live";
import {
  PRODUCT_BY_SLUG_QUERY,
  RELATED_PRODUCTS_QUERY,
} from "@/lib/sanity/queries/products";
import { ProductGallery } from "@/components/app/ProductGallery";
import { ProductInfo } from "@/components/app/ProductInfo";
import { ProductCard } from "@/components/app/ProductCard";
import { pageMetadata, siteUrl, structuredData } from "@/lib/seo";
import { pricedOptions } from "@/lib/commerce/costs";
import { ProductCustomization } from "@/components/storefront/ProductCustomization";
import { FABRIC_MATERIALS_QUERY } from "@/lib/sanity/queries/fabrics";
import { client } from "@/sanity/lib/client";
import type { FabricMaterial } from "@/lib/customization/fabrics";

interface Props {
  params: Promise<{ slug: string }>;
}
const getProduct = cache(
  async (slug: string) =>
    (await sanityFetch({ query: PRODUCT_BY_SLUG_QUERY, params: { slug } }))
      .data,
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: "Piece not found", robots: { index: false } };
  const title = product.seo?.title || product.name || "Adire piece";
  const description =
    product.seo?.description ||
    `Discover ${product.name} from AdirEssence. Explore photographs, product details and care, choose your fit and shop online.`;
  const metadata = pageMetadata(title, description, `/shop/products/${slug}`);
  const image = product.images?.[0]?.asset?.url;
  return {
    ...metadata,
    openGraph: {
      ...metadata.openGraph,
      ...(image
        ? { images: [{ url: image, alt: product.name || "Adire piece" }] }
        : {}),
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();
  const schedule = await getRates()
    .then(({ config: { readyDays, customMin, customMax } }) => ({
      readyDays,
      customMin,
      customMax,
    }))
    .catch(() => undefined);
  const materials = product.customizationEnabled
    ? await client
        .fetch<FabricMaterial[]>(
          FABRIC_MATERIALS_QUERY,
          {},
          { cache: "no-store", stega: false },
        )
        .then((rows) => pricedOptions(product, rows))
        .catch(() => [] as FabricMaterial[])
    : [];
  const { data: related } = await sanityFetch({
    query: RELATED_PRODUCTS_QUERY,
    params: {
      id: product._id,
      categoryId: product.category?._id || "",
      adireOnly: /adire/i.test(product.name || ""),
    },
  });
  const offer = purchaseOptions(
    product,
    materials,
    [],
    purchaseSizing(product.category) === "alpha",
    true,
  );
  const url = siteUrl(`/shop/products/${slug}`);
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: structuredData({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "Product",
                name: product.name,
                url,
                image: product.images?.flatMap((image) =>
                  image.asset?.url ? [image.asset.url] : [],
                ),
                description:
                  product.seo?.description ||
                  `${product.name} from the AdirEssence collection.`,
                ...(product.sku ? { sku: product.sku } : {}),
                brand: { "@type": "Brand", name: "AdirEssence" },
                ...(offer.low > 0
                  ? {
                      offers: {
                        "@type": "Offer",
                        url,
                        price: offer.low,
                        priceCurrency: "NGN",
                        availability: offer.selected?.available.some(
                          (o) => o.kind === "ready",
                        )
                          ? "https://schema.org/InStock"
                          : "https://schema.org/PreOrder",
                        itemCondition: "https://schema.org/NewCondition",
                      },
                    }
                  : {}),
              },
              {
                "@type": "BreadcrumbList",
                itemListElement: [
                  {
                    "@type": "ListItem",
                    position: 1,
                    name: "Home",
                    item: siteUrl(),
                  },
                  {
                    "@type": "ListItem",
                    position: 2,
                    name: "The collection",
                    item: siteUrl("/shop"),
                  },
                  {
                    "@type": "ListItem",
                    position: 3,
                    name: product.name,
                    item: url,
                  },
                ],
              },
            ],
          }),
        }}
      />
      <div className="sf-width sf-product-page pb-16">
        <nav className="sf-breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href="/shop">The collection</Link>
          {product.category?.slug && (
            <>
              <span aria-hidden="true">/</span>
              <Link href={`/shop?category=${product.category.slug}`}>
                {product.category.title}
              </Link>
            </>
          )}
          <span aria-hidden="true">/</span>
          <span aria-current="page">{product.name}</span>
        </nav>
        <ProductCustomization
          product={product}
          materials={materials}
          key={product._id}
        >
          <div className="sf-product-detail">
            <ProductGallery />
            <ProductInfo product={product} schedule={schedule} />
          </div>
        </ProductCustomization>
      </div>
      {related.length > 0 && (
        <section
          className="sf-section sf-width"
          aria-labelledby="related-heading"
        >
          <div className="sf-section-intro">
            <h2 id="related-heading" className="sf-display sf-section-heading">
              In good
              <br />
              company.
            </h2>
            <Link href="/shop" className="sf-link">
              Explore the collection
            </Link>
          </div>
          <div className="sf-product-grid">
            {related.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
