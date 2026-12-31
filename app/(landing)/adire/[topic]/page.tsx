import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { pageMetadata, siteUrl, structuredData } from "@/lib/seo";
import { styleGuides } from "@/lib/commerce/style-guides";

export const dynamicParams = false;
export function generateStaticParams() {
  return styleGuides.map(({ slug }) => ({ topic: slug }));
}
type Props = { params: Promise<{ topic: string }> };
async function readGuide({ params }: Props) {
  const { topic } = await params;
  const guide = styleGuides.find((g) => g.slug === topic);
  if (!guide) notFound();
  return guide;
}
export async function generateMetadata(props: Props) {
  const { slug, title, description, photo, alt } = await readGuide(props);
  const meta = pageMetadata(title, description, "/adire/" + slug);
  return {
    ...meta,
    openGraph: { ...meta.openGraph, images: [{ url: siteUrl(photo), alt }] },
    twitter: { ...meta.twitter, images: [siteUrl(photo)] },
  };
}
export default async function StyleGuide(props: Props) {
  const guide = await readGuide(props);
  const {
    slug,
    title,
    description,
    photo,
    alt,
    caption,
    shop,
    action,
    sections,
    references,
  } = guide;
  const url = siteUrl("/adire/" + slug);
  const collection = "/shop?category=" + shop;
  return (
    <article className="sf-width pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: structuredData({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebPage",
                name: title,
                url,
                description,
                image: siteUrl(photo),
                isPartOf: { "@id": siteUrl("/#website") },
                inLanguage: "en-NG",
                breadcrumb: { "@id": url + "#breadcrumb" },
              },
              {
                "@type": "BreadcrumbList",
                "@id": url + "#breadcrumb",
                itemListElement: [
                  ["Home", siteUrl()],
                  ["Adire buying guide", siteUrl("/adire")],
                  [title, url],
                ].map(([name, item], i) => ({
                  "@type": "ListItem",
                  position: i + 1,
                  name,
                  item,
                })),
              },
            ],
          }),
        }}
      />
      <header className="grid items-center gap-8 pt-9 pb-12 md:grid-cols-[1.1fr_1fr] md:gap-14 md:py-16">
        <div>
          <nav
            aria-label="Breadcrumb"
            className="mb-7 flex flex-wrap gap-x-3 gap-y-1 text-xs uppercase tracking-widest font-semibold"
          >
            <Link href="/adire" className="underline underline-offset-4">
              Adire buying guide
            </Link>
            <span aria-hidden>/</span>
            {guide.label}
          </nav>
          <h1 className="sf-display uppercase text-[clamp(2.9rem,7.3vw,7rem)] max-w-[14ch] text-balance">
            {title}
          </h1>
          <p className="sf-body mt-6">{guide.intro}</p>
          <Link className="sf-button mt-7" href={collection}>
            {action}
            <ArrowUpRight size={18} aria-hidden />
          </Link>
        </div>
        <figure>
          <Link
            href={collection}
            className="block relative overflow-hidden bg-white aspect-[5/6] max-h-[590px]"
          >
            <Image
              src={photo}
              alt={alt}
              priority
              fill
              sizes="(max-width:767px) 92vw, 43vw"
              className="object-contain p-6 lg:p-10"
            />
          </Link>
          <figcaption className="sf-body mt-3 text-sm">{caption}</figcaption>
        </figure>
      </header>
      <div className="border-y divide-y">
        {sections.map(([heading, copy, href, label], index) => (
          <section
            key={heading}
            className="grid gap-4 py-8 md:grid-cols-[1fr_1.4fr] md:gap-12 md:py-10"
          >
            <div className="flex gap-5">
              <span className="pt-1 text-xs font-semibold tabular-nums text-[var(--brand-green)]">
                0{index + 1}
              </span>
              <h2 className="sf-display uppercase text-[clamp(2rem,3.4vw,3.6rem)] text-balance">
                {heading}
              </h2>
            </div>
            <div>
              <p className="sf-body">{copy}</p>
              <Link
                href={href}
                className="mt-4 inline-flex gap-2 items-center font-semibold underline underline-offset-4"
              >
                {label}
                <ArrowUpRight aria-hidden size={15} />
              </Link>
            </div>
          </section>
        ))}
      </div>
      {references.length > 0 && (
        <aside className="mt-8 text-sm leading-7">
          <h2 className="font-semibold">Further reading</h2>
          {references.map(([href, label]) => (
            <a
              key={href}
              className="block underline underline-offset-4"
              href={href}
            >
              {label}
            </a>
          ))}
        </aside>
      )}
      <nav
        aria-label="Continue exploring"
        className="mt-12 flex flex-wrap gap-6 font-semibold"
      >
        {styleGuides
          .filter((g) => g.slug !== slug)
          .map((g) => (
            <Link
              key={g.slug}
              href={"/adire/" + g.slug}
              className="underline underline-offset-4"
            >
              {g.link}
            </Link>
          ))}
        <Link href="/shop?view=all" className="underline underline-offset-4">
          Shop all pieces
        </Link>
      </nav>
    </article>
  );
}
