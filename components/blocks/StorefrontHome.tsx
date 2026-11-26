import Image from "@/components/storefront/SanityImage";
import { HeroSection } from "@/components/blocks/HeroSection";
import { ProductCard } from "@/components/app/ProductCard";
import { MotionLink } from "@/components/storefront/MotionLink";
import { DyeMark } from "@/components/storefront/DyeMark";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
import { productImage } from "@/lib/storefront";
import type { STOREFRONT_QUERYResult } from "@/sanity.types";

export function StorefrontHome({ data }: { data: STOREFRONT_QUERYResult }) {
  const content = data.content;
  const curated = (content?.featuredProducts ?? []).filter(
    (p): p is NonNullable<typeof p> => !!p?.slug,
  );
  const products = curated.length ? curated : data.products;
  const mainProduct =
    products.find((p) => p.category?.slug === "two-piece") ||
    products.find((p) => p.category?.slug === "trousers") ||
    products[0];
  const shirt = products.find(
    (p) => p.category?.slug === "shirts" && p._id !== mainProduct?._id,
  );
  const primary =
    content?.heroProduct ||
    (mainProduct
      ? {
          _id: mainProduct._id,
          name: mainProduct.name,
          slug: mainProduct.slug,
          image: mainProduct.images?.[0] || null,
        }
      : null);
  const secondary =
    content?.secondaryProduct ||
    (shirt
      ? {
          _id: shirt._id,
          name: shirt.name,
          slug: shirt.slug,
          image: shirt.images?.[0] || null,
        }
      : null);
  const storyImage =
    productImage(content?.storyImage, 1000) ||
    data.about?.image ||
    productImage(mainProduct?.images?.[0], 1000);
  return (
    <>
      <HeroSection
        heading={content?.heroHeading}
        copy={content?.heroCopy}
        primary={primary}
        secondary={secondary}
      />
      <div className="sf-values">
        <span>Heritage patterns</span>
        <DyeMark />
        <span>Everyday expression</span>
        <DyeMark />
        <span>Always your own</span>
      </div>
      <section
        className="sf-section sf-width"
        aria-labelledby="featured-heading"
      >
        <div className="sf-section-intro">
          <h2 id="featured-heading" className="sf-display sf-section-heading">
            {content?.collectionHeading || "A pattern for every personality."}
          </h2>
          <div>
            <p className="sf-body mb-5">
              Shirts, sets and everything in between. Meet the pieces that do
              things a little differently.
            </p>
            <MotionLink href="/shop" className="sf-link">
              Explore the collection
            </MotionLink>
          </div>
        </div>
        {products.length ? (
          <div className="sf-product-grid">
            {products.slice(0, 4).map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        ) : (
          <div className="sf-empty">
            <h3>The collection is on its way.</h3>
            <MotionLink href="/shop" className="sf-button">
              Visit the shop
            </MotionLink>
          </div>
        )}
      </section>
      <section
        className="sf-section sf-categories"
        id="categories"
        aria-labelledby="categories-heading"
      >
        <div className="sf-width">
          <div className="sf-section-intro">
            <h2
              id="categories-heading"
              className="sf-display sf-section-heading"
            >
              Same roots.
              <br />
              Different moods.
            </h2>
            <p className="sf-body">
              Find your shape. Make it a full look, or let one piece do the
              talking.
            </p>
          </div>
          <div className="sf-category-grid">
            {data.categories
              .filter((c) => c.slug)
              .map((category) => {
                const src = productImage(category.image, 800);
                return (
                  <a
                    key={category._id}
                    href={`/shop?category=${category.slug}`}
                    className="sf-category-card"
                  >
                    {src && (
                      <div className="sf-category-image">
                        <Image
                          src={src}
                          alt={category.title || "Adire collection"}
                          fill
                          sizes="(max-width: 767px) 48vw, 33vw"
                        />
                      </div>
                    )}
                    <h3>{category.title}</h3>
                  </a>
                );
              })}
          </div>
        </div>
      </section>
      <section
        className="sf-story sf-section"
        id="about"
        aria-labelledby="story-heading"
      >
        <div className="sf-width sf-story-grid">
          <div className="sf-story-visual">
            {storyImage && (
              <Image
                src={storyImage}
                alt={
                  content?.storyImage?.alt ||
                  "An AdirEssence piece, rooted in Adire"
                }
                fill
                sizes="(max-width: 767px) 100vw, 45vw"
              />
            )}
          </div>
          <ScrollReveal animation="fade-up" duration={0.7}>
            <div className="sf-story-copy">
              <h2 className="sf-display" id="story-heading">
                {content?.storyHeading || "Old roots.\nNew expression."}
              </h2>
              <p>
                {content?.storyCopy ||
                  data.about?.description ||
                  "Adire is a language of pattern. At AdirEssence, we bring that heritage into pieces that feel at home in your everyday. Wear it your way. Make the story your own."}
              </p>
              <MotionLink href="/about" className="sf-button sf-button--light">
                Meet AdirEssence
              </MotionLink>
            </div>
          </ScrollReveal>
        </div>
      </section>
      {products.length > 4 && (
        <section
          className="sf-section sf-width"
          aria-labelledby="more-pieces-heading"
        >
          <div className="sf-section-intro">
            <h2
              id="more-pieces-heading"
              className="sf-display sf-section-heading"
            >
              Your next
              <br />
              favourite.
            </h2>
            <MotionLink href="/shop" className="sf-link">
              See every piece
            </MotionLink>
          </div>
          <div className="sf-product-grid">
            {products.slice(4, 8).map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
