import Image from "@/components/storefront/SanityImage";
import { optionalContent } from "@/sanity/lib/live";
import { STOREFRONT_QUERY } from "@/lib/sanity/queries/storefront";
import { MotionLink } from "@/components/storefront/MotionLink";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
import { productImage } from "@/lib/storefront";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata(
  "Our story",
  "Meet AdirEssence. We bring the expressive patterns of Adire into shirts, sets, skirts and everyday pieces, bridging heritage and personal style.",
  "/about",
);
export default async function AboutPage() {
  const { data } = await optionalContent({ query: STOREFRONT_QUERY });
  const image =
    productImage(data?.content?.storyImage, 1200) ||
    data?.about?.image ||
    productImage(data?.products[0]?.images?.[0], 1200);
  return (
    <>
      <section className="sf-width sf-page-hero">
        <h1 className="sf-display">
          Old roots.
          <br />
          New expression.
        </h1>
        <p>
          {data?.about?.description ||
            "AdirEssence brings the expressive patterns of Adire into everyday dressing. It is heritage, seen through your own sense of style."}
        </p>
      </section>
      <section className="sf-width sf-about-lead pb-20">
        <div className="sf-about-lead-visual">
          {image && (
            <Image
              src={image}
              alt={data?.content?.storyImage?.alt || "AdirEssence Adire design"}
              fill
              sizes="(max-width: 767px) 100vw, 50vw"
              priority
            />
          )}
        </div>
        <ScrollReveal>
          <div>
            <h2 className="sf-display sf-section-heading">
              Culture isn’t
              <br />
              just an occasion.
            </h2>
            <p className="sf-body mt-6">
              An expressive shirt. An easy pair of jorts. A matching set that
              feels like you. We believe the patterns you love belong in the
              life you live, wherever the day takes you.
            </p>
            <p className="sf-body mt-4">
              Our collection is a meeting of cultural expression and personal
              style. Start with one piece, make it a whole look, or wear it
              alongside the favourites already in your wardrobe.
            </p>
            <MotionLink href="/shop" className="sf-button mt-7">
              Find your expression
            </MotionLink>
          </div>
        </ScrollReveal>
      </section>
      <section className="sf-story sf-section">
        <div className="sf-width sf-story-grid">
          <h2 className="sf-display sf-section-heading">
            A piece of
            <br />
            your story.
          </h2>
          <div className="sf-story-copy">
            <p className="!mt-0">
              Style is personal. Our tops use letter sizes, while trousers,
              jorts and skirts let you add the measurements that make the piece
              yours.
            </p>
            <MotionLink
              href="/size-guide"
              className="sf-button sf-button--light"
            >
              Find your fit
            </MotionLink>
          </div>
        </div>
      </section>
    </>
  );
}
