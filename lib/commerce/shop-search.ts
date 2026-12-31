// Only curate public collections. Arbitrary searches and filter permutations
// are useful to a visitor, but are not separate landing pages.
export const collectionCopy: Record<string, [string, string]> = {
  trousers: [
    "Adire trousers",
    "Compare wide legs, pleats and cargo pockets. Check waist and hip measurements on the size chart, then add your height to guide the tailor.",
  ],
  "two-piece": [
    "Adire two-piece sets",
    "Wear a matching set together or pair the top with plain trousers. Check both upper and lower body measurements before choosing a size.",
  ],
  gowns: [
    "Adire gowns and dresses",
    "Find a dress for a celebration or a relaxed weekend. Compare your bust, waist and hip measurements, then give your height for the hem.",
  ],
  jumpsuits: [
    "Adire jumpsuits",
    "A jumpsuit needs room to sit as well as stand. Check the bust and hip ranges and add your height so the tailor can plan the length.",
  ],
  corsets: [
    "Adire corsets",
    "Shop tailored tops for high-waisted skirts and trousers. Use the bust and waist ranges on each piece to check the fit.",
  ],
  ties: [
    "Adire ties",
    "Add a small stretch of pattern to a plain white shirt. Check the available fabric colours directly on the tie you like.",
  ],
  shirts: [
    "Adire shirts",
    "Explore ready-to-wear shirts by colour. Each dye has its own photo and size count, so check the selected colour before ordering.",
  ],
  "t-shirts": [
    "Adire T-shirts",
    "Discover casual tie-dye T-shirts. Choose a colour to check the photo and available ready-to-wear sizes.",
  ],
  skirts: [
    "Adire skirts",
    "Compare short hems and longer silhouettes. Use the waist and hip measurements on each size chart to choose the fit.",
  ],
  shorts: [
    "Adire shorts",
    "Find a relaxed fit for warm days. Check the waist and length of each style, then choose the colour and size you want.",
  ],
  jorts: [
    "Adire jorts",
    "Explore denim shorts with Adire details. Pair them with a plain top to bring out the pattern in the pleats.",
  ],
  accessories: [
    "Adire accessories",
    "Bring a tie or a small touch of pattern to a work outfit. Each piece lists its own available colours.",
  ],
  tops: [
    "Adire tops",
    "Compare finished shirts with made-to-order corsets. Check the photo, fit and size options on the piece you like.",
  ],
  bottoms: [
    "Adire bottoms",
    "Compare skirts, trousers, shorts and jorts. Check the size guide before choosing a finished or made-to-order piece.",
  ],
};
export function collectionMeta(
  params: Record<string, string | undefined>,
  hasProducts = true,
) {
  const slug = params.category || "";
  const entry = Object.hasOwn(collectionCopy, slug)
    ? collectionCopy[slug]
    : null;
  const all = !slug && params.view === "all";
  const path = entry
    ? "/shop?category=" + slug
    : all
      ? "/shop?view=all"
      : "/shop";
  const clean = Object.keys(params).every(
    (k) =>
      (k === "category" && !!entry) ||
      (k === "view" && all) ||
      /^(utm_(source|medium|campaign|term|content|id)|gclid|fbclid|msclkid)$/.test(
        k,
      ),
  );
  return {
    path,
    index: clean && hasProducts,
    title:
      entry?.[0] ||
      (all
        ? "All Adire clothing and accessories"
        : "Shop Nigerian Adire clothing"),
    description:
      entry?.[1] ||
      (all
        ? "Browse the full Adire Essence collection of tie-dye shirts, gowns, trousers, jumpsuits, matching sets and accessories."
        : "Explore Nigerian cultural wear from Adire Essence. Find ready-to-wear shirts, tailored trousers, dresses, matching sets and Adire ties."),
  };
}
