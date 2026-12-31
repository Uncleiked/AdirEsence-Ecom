// One public URL per distinct buying decision. Keep the research CSV private.
export const styleGuides = [
  {
    slug: "kampala",
    label: "Fabric guide",
    title: "Kampala fabric and Adire in Nigeria",
    link: "Kampala or Adire?",
    description:
      "Shopping for Nigerian Kampala clothing? Learn how Adire, batik and tie-dye relate, what to check in a photograph and how to choose a gown or shirt.",
    intro:
      "In Nigerian markets, you may hear a seller call a colourful wax-resist cloth Kampala. Another might call it Adire or batik. If you have a particular look in mind, a photo of the pattern and a question about the dye technique will get you further than the name alone.",
    photo: "/catalog/gowns/festival-pocket-gown.png",
    alt: "A sleeveless pocket gown with red edges and rows of yellow marks on purple",
    caption:
      "Notice how the bands of colour meet the pockets. Ask to see the placement on your size.",
    shop: "gowns",
    action: "Browse Adire gowns",
    sections: [
      [
        "What does each name tell you?",
        "Adire is a Yoruba tradition of resist dyeing. Parts of the cloth are protected so the dye takes differently across the surface. Tying, stitching and applying a paste can all create marks. Batik usually describes a wax resist. People use the name Kampala differently, so check the listing or ask us which process was used on the piece you like.",
        "/adire",
        "Explore Nigerian Adire clothing",
      ],
      [
        "Is the fabric cotton?",
        "Cotton describes the fibre. Tie-dye describes a way of making a pattern. Ask about both, especially if you want a soft shirt or a dress with more structure. If you are comparing Adire with Ankara prints or woven Aso Oke, check the cloth, technique and weight separately.",
        "/contact",
        "Ask about a fabric",
      ],
      [
        "Can I buy the pattern in the photo?",
        "We sell clothing. Open a piece and select its colour to see the available photo and sizes. For a one-off shirt, check that the exact colour and size are in stock. For a tailored gown, the maker may cut across another part of the pattern. If a particular stripe matters, confirm its placement before paying.",
        "/shop?category=shirts",
        "See ready-to-wear shirts",
      ],
      [
        "What should I send the tailor?",
        "Share the product name, colour and size. For a gown, compare your bust, waist and hips with the chart and measure your height barefoot. Tell us if the outfit is for a fixed date so we can check both sewing time and delivery to your address.",
        "/size-guide",
        "Check your measurements",
      ],
    ],
    references: [
      [
        "https://fadan.ng/adire/",
        "Fashion Designers Association of Nigeria on Adire and Kampala",
      ],
      [
        "https://www.vam.ac.uk/articles/adire-tied-and-dyed-indigo-textiles/",
        "The V&A on Yoruba resist dyeing",
      ],
    ],
  },
  {
    slug: "modern-fashion",
    label: "Style guide",
    title: "Modern Nigerian fashion with Adire",
    link: "How to style Adire today",
    description:
      "Build a modern Adire outfit with Nigerian streetwear, a simple work look or a matching set. Shop shirts, ties, corsets and wide-leg trousers at Adire Essence.",
    intro:
      "Start with the piece you already love. A white shirt, dark jeans or everyday trainers can all work with Adire. Pick one colour from the pattern, repeat it once and let the cut do the rest.",
    photo: "/catalog/corsets/contour-adire-corset.png",
    alt: "Indigo Adire corset with wide straps, pale resist marks and a pointed hem",
    caption:
      "Pair the pointed hem with a high waist. A pale skirt picks up the light marks in the indigo.",
    shop: "corsets",
    action: "Shop Adire corsets",
    sections: [
      [
        "A cool streetwear fit",
        "Try a loose Adire shirt over a plain vest with wide denim shorts. Let the shirt hang open so the vest breaks up the pattern. If the shorts already have bold Adire panels, switch to a plain T-shirt and keep the detail below the waist.",
        "/shop?category=jorts",
        "Explore Adire jorts",
      ],
      [
        "A clean office aesthetic",
        "A black and cream Adire tie changes the feel of a white shirt and pressed trousers. Keep the shirt plain, centre the knot and let the tip meet the top of your waistband. For a less formal day, swap the tie for a patterned shirt tucked into dark trousers.",
        "/shop?category=ties",
        "Find a tie",
      ],
      [
        "One matching set, three outfits",
        "Wear both pieces with simple sandals for brunch. Later, put the top over dark denim. On a third day, wear the bottoms with a fitted neutral tee. Before ordering, check both the chest or bust measurement and the waist and hip ranges.",
        "/shop?category=two-piece",
        "Compare two-piece sets",
      ],
      [
        "A soft look for a celebration",
        "Choose a flowing gown with a small repeat or pair a fitted top with a long skirt. For a wedding, ask about the dress code and family colours first. Choose a bag in the quieter shade of the cloth, then check the hem with the shoes you plan to wear.",
        "/shop?category=skirts",
        "Browse skirts",
      ],
      [
        "Shopping for someone in Nigeria?",
        "Ask for their measurements and compare them with the chart for that piece. Check whether it needs tailoring. At checkout, use the recipient’s delivery address to see which services and fees are available before paying.",
        "/shipping-returns",
        "Check delivery and returns",
      ],
    ],
    references: [],
  },
] as const;

export function guideForSearch(input: string) {
  if (/\b(kampala|batik|ankara|aso[ -]?oke)\b/i.test(input))
    return styleGuides[0];
  if (
    /\b(style|fashion|aesthetic|streetwear|outfit|outfits|cool|modern)\b/i.test(
      input,
    )
  )
    return styleGuides[1];
}
