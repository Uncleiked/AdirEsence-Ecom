export const families = [
  {
    title: "Bottoms",
    slug: "bottoms",
    children: [
      "trousers",
      "skirts",
      "shorts",
      "jorts",
      "jeans",
      "leggings",
      "joggers",
      "pants",
      "denim-shorts",
      "culottes",
    ],
  },
  {
    title: "Tops",
    slug: "tops",
    children: [
      "shirts",
      "t-shirts",
      "round-necks",
      "round-neck",
      "roundnecks",
      "roundneck",
      "tees",
      "tshirts",
      "corsets",
      "blouses",
      "tank-tops",
      "singlets",
      "jackets",
      "hoodies",
    ],
  },
  {
    title: "Accessories",
    slug: "accessories",
    children: ["ties", "hats", "caps", "bags", "scarves", "belts"],
  },
];
const alwaysShow = [
  "trousers",
  "skirts",
  "shorts",
  "jorts",
  "shirts",
  "t-shirts",
  "corsets",
  "ties",
  "hats",
  "caps",
];
export function groupFor(slug?: string | null) {
  return families.find(
    (g) => g.slug === slug || g.children.includes(slug || ""),
  );
}
export function collections<
  T extends {
    slug?: string | null;
    title?: string | null;
    image?: unknown;
    _id: string;
  },
>(items: T[]) {
  const groups = families.map((g) => {
    const children = g.children.flatMap((slug) => {
      const found = items.find((i) => i.slug === slug);
      if (!found && !alwaysShow.includes(slug)) return [];
      return [
        {
          slug,
          title:
            found?.title ||
            (slug === "t-shirts"
              ? "T-shirts"
              : slug[0].toUpperCase() + slug.slice(1)),
        },
      ];
    });
    const image = g.children
      .map((s) => items.find((i) => i.slug === s)?.image)
      .find(Boolean) as T["image"];
    return { _id: g.slug, slug: g.slug, title: g.title, image, children };
  });
  return [
    ...groups,
    ...items
      .filter((i) => i.slug && !groupFor(i.slug))
      .map((i) => ({
        ...i,
        slug: i.slug!,
        title: i.title || i.slug!,
        children: [] as { slug: string; title: string }[],
      })),
  ];
}
