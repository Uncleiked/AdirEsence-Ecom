import { styleGuides } from "@/lib/commerce/style-guides";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { pageMetadata, siteUrl, structuredData } from "@/lib/seo";

const title = "Where to buy Adire clothing in Nigeria";
const description =
  "A guide to shopping Nigerian cultural wear at Adire Essence. Compare ready-made shirts, tailored sets, dress sizes, dye patterns and delivery options.";
const cover = "/catalog/gowns/starfall-kaftan-gown.png";
const base = pageMetadata(title, description, "/adire");
export const metadata = {
  ...base,
  openGraph: {
    ...base.openGraph,
    images: [{ url: cover, alt: "Starfall Adire kaftan gown" }],
  },
};

const looks = [
  [
    "01",
    "For the office",
    "Try a patterned tie with a plain white shirt, or wear a tucked-in Adire shirt with dark trousers. For a quieter look, let one colour in the print match your shoes.",
    "ties",
    "Ties",
    "shirts",
    "Shirts",
  ],
  [
    "02",
    "For a celebration",
    "A long gown lets a large pattern flow from shoulder to hem. Prefer separates? Pair a fitted corset with a high-waisted skirt and pick up one shade in your jewellery.",
    "gowns",
    "Gowns",
    "corsets",
    "Corsets",
    "skirts",
    "Skirts",
  ],
  [
    "03",
    "For the weekend",
    "Balance loose shorts or jorts with a close-fitting plain top. With a matching set, wear both pieces together today and save the shirt for another look with jeans.",
    "two-piece",
    "Two-piece sets",
    "shorts",
    "Shorts",
    "jorts",
    "Jorts",
  ],
] as const;
const questions = [
  [
    "What is Adire?",
    "Àdìrẹ is a Yoruba textile tradition from south-western Nigeria. Parts of the cloth resist the dye, leaving a pattern when the textile is opened up. The classic combination is indigo and white. Our collection also includes warmer colours and mixed dyes.",
    "https://www.vam.ac.uk/articles/adire-tied-and-dyed-indigo-textiles/",
    "Explore the history at the V&A",
  ],
  [
    "How do I tell whether a piece is ready or needs tailoring?",
    "Check your size and colour together on the product page. Ready-to-wear shirts have a count for each size. Gowns, trousers, jumpsuits, corsets and matching sets are made to order. Allow time for sewing as well as delivery.",
    "/shop?category=jumpsuits",
    "Explore jumpsuits",
  ],
  [
    "Which size should I choose?",
    "Measure your body with the tape level and relaxed. For trousers, compare waist and hips. For a gown or two-piece, check bust or chest as well. Use the chart on that piece. When asked for height, stand barefoot and measure from the floor to the top of your head.",
    "/size-guide",
    "Open the size guide",
  ],
  [
    "Will the pattern match the photo?",
    "Look for a photo of the selected colour and check the sample size. Dye placement can shift when fabric is cut in another size. A fixed design comes in the pictured colour mix. A disabled option cannot currently be ordered.",
    "/shop?category=trousers",
    "See trouser options",
  ],
  [
    "Why can the price change with size?",
    "Some cuts need more cloth. Select a size and colour to see the price for that combination before adding it to your bag. If two sizes use the same cut length, there may be no change.",
    "/shop?category=bottoms",
    "Compare bottoms",
  ],
  [
    "Can I get Adire delivered to my address?",
    "Enter your delivery country and address at checkout to check the available service and fee before you pay. Ordering for an event? Check the lead time for your size and contact us if you need it by a specific day.",
    "/shipping-returns",
    "Read about delivery and returns",
  ],
  [
    "How do I care for a tie-dye piece?",
    "Start with the care instructions on the listing or garment. If washing is allowed, wash the first time separately and keep damp dyed fabric away from light clothing. Ask us before washing a piece with lace or a structured lining.",
    "/contact",
    "Ask about a piece",
  ],
] as const;
export default function AdireGuide() {
  return (
    <article className="sf-width pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: structuredData({
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: title,
            description,
            url: siteUrl("/adire"),
            image: siteUrl(cover),
            isPartOf: { "@id": siteUrl("/#website") },
            inLanguage: "en-NG",
          }),
        }}
      />
      <header className="grid items-center gap-8 py-10 md:grid-cols-[1.2fr_1fr] md:gap-16 md:py-16">
        <div>
          <p className="mb-6 text-xs uppercase tracking-[0.2em] font-semibold">
            Adire Essence &nbsp; / &nbsp; Buying guide
          </p>
          <h1 className="sf-display uppercase text-[clamp(3.4rem,7vw,7rem)] max-w-[13ch]">
            Where to buy Adire clothing in Nigeria
          </h1>
          <p className="sf-body mt-6">
            Shop Nigerian cultural wear online at Adire Essence. Start with a
            ready-to-wear shirt, try a matching set or choose a gown that a
            tailor will make for your height. Each piece shows the colours and
            sizes you can order.
          </p>
          <Link
            href="/shop?view=all"
            className="inline-flex gap-3 items-center bg-emerald-950 text-white px-6 py-4 mt-7 font-semibold"
          >
            Shop all pieces <ArrowUpRight size={18} aria-hidden />
          </Link>
        </div>
        <Link
          href="/shop?category=gowns"
          className="group block relative overflow-hidden bg-stone-100 aspect-[4/5] max-h-[640px] w-full"
        >
          <Image
            src={cover}
            alt="Starfall Adire kaftan gown from the Adire Essence collection"
            fill
            sizes="(max-width: 767px) 100vw, 42vw"
            className="object-contain transition-transform duration-700 motion-safe:group-hover:scale-[1.03]"
            priority
          />
        </Link>
      </header>
      <nav
        aria-label="More Adire guides"
        className="grid gap-6 md:grid-cols-2 border-t py-10 md:gap-12"
      >
        {styleGuides.map((g) => (
          <Link
            key={g.slug}
            href={"/adire/" + g.slug}
            className="group flex items-center gap-4"
          >
            <Image
              src={g.photo}
              alt=""
              width={96}
              height={116}
              className="bg-white object-contain w-20 h-24 p-2"
            />
            <span>
              <span className="block mb-2 text-xs uppercase tracking-widest">
                {g.label}
              </span>
              <span className="text-lg md:text-2xl font-semibold group-hover:underline underline-offset-4">
                {g.link}
                <ArrowUpRight
                  className="ml-2 inline-block"
                  aria-hidden
                  size={18}
                />
              </span>
            </span>
          </Link>
        ))}
      </nav>
      <section
        aria-label="Outfit ideas"
        className="grid md:grid-cols-3 gap-10 py-12 border-y"
      >
        {looks.map(([num, heading, copy, ...links]) => (
          <div key={num}>
            <p className="text-xs tracking-widest font-medium mb-3">{num}</p>
            <h2 className="sf-display text-4xl uppercase">{heading}</h2>
            <p className="sf-body my-4">{copy}</p>
            <div className="flex flex-wrap gap-4">
              {links.map((slug, i) =>
                i % 2 ? null : (
                  <Link
                    className="underline underline-offset-4 font-semibold"
                    key={slug}
                    href={"/shop?category=" + slug}
                  >
                    {links[i + 1]}
                  </Link>
                ),
              )}
            </div>
          </div>
        ))}
      </section>
      <section className="mt-14 grid gap-8 lg:grid-cols-[1fr_2fr]">
        <h2 className="sf-display sf-section-heading">Before you order</h2>
        <div className="divide-y">
          {questions.map(([heading, copy, href, label]) => (
            <div className="py-7 first:pt-0" key={heading}>
              <h3 className="text-xl font-semibold">{heading}</h3>
              <p className="sf-body my-3">{copy}</p>
              <Link
                href={href}
                className="underline underline-offset-4 text-sm font-semibold"
              >
                {label}
              </Link>
            </div>
          ))}
        </div>
      </section>
    </article>
  );
}
