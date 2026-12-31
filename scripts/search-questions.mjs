// Editorial planning only. These are possible queries, not measured search volume.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const styles = [
  [
    "shirts",
    "Adire shirts",
    "the shoulder seams",
    "a white T-shirt",
    "plain chinos",
  ],
  [
    "two-piece",
    "Adire two-piece sets",
    "the trouser or skirt waist",
    "plain trainers",
    "a neutral bag",
  ],
  [
    "trousers",
    "Adire trousers",
    "the inside leg",
    "a tucked-in shirt",
    "a plain vest",
  ],
  [
    "gowns",
    "Adire gowns",
    "the shoulder-to-hem length",
    "low heels",
    "a small clutch",
  ],
  [
    "jumpsuits",
    "Adire jumpsuits",
    "the torso length",
    "flat sandals",
    "a belt",
  ],
  [
    "corsets",
    "Adire corsets",
    "the bust measurement",
    "wide-leg trousers",
    "a plain maxi skirt",
  ],
  [
    "skirts",
    "Adire skirts",
    "the waist and hip measurements",
    "a fitted vest",
    "a white blouse",
  ],
  ["shorts", "Adire shorts", "the inseam", "a loose shirt", "white trainers"],
  [
    "jorts",
    "Adire jorts",
    "the leg opening",
    "a sleeveless top",
    "an oversized tee",
  ],
  ["ties", "Adire ties", "the blade width", "a navy suit", "a white shirt"],
  [
    "t-shirts",
    "Adire T-shirts",
    "the chest width",
    "loose jeans",
    "a denim jacket",
  ],
  [
    "gowns",
    "Adire kaftans",
    "the sleeve length",
    "a colourful headwrap",
    "flat slides",
  ],
];

const places = [
  "Lagos",
  "Abuja",
  "Ibadan",
  "Port Harcourt",
  "Abeokuta",
  "Benin City",
  "Enugu",
  "Kano",
  "Ilorin",
  "Calabar",
  "Jos",
  "Uyo",
  "Kaduna",
  "Akure",
  "Asaba",
  "Owerri",
  "Warri",
  "Onitsha",
  "Accra",
  "Nairobi",
  "Johannesburg",
  "London",
  "Toronto",
  "Houston",
  "Dubai",
];
const shades = [
  "indigo",
  "navy blue",
  "teal",
  "sky blue",
  "black and white",
  "forest green",
  "olive green",
  "gold and brown",
  "terracotta",
  "chocolate brown",
  "cream",
  "lilac",
  "purple",
  "burgundy",
  "red",
  "mustard yellow",
  "orange",
  "sage green",
  "pink",
  "mixed colours",
];
const occasions = [
  "a birthday dinner",
  "an outdoor party",
  "a gallery opening",
  "a family portrait",
  "a weekend away",
  "a music festival",
  "a date",
  "a graduation party",
  "a Lagos fashion event",
  "Sunday brunch",
];
const aesthetics = [
  "a clean aesthetic",
  "a modern Nigerian look",
  "a bold streetwear look",
  "a cool casual outfit",
  "a minimalist wardrobe",
  "an earthy colour palette",
  "a vintage-inspired outfit",
  "a soft aesthetic",
  "a contemporary African look",
  "a gender-neutral outfit",
];

const guide = "/adire",
  fashion = "/adire/modern-fashion",
  cloth = "/adire/kampala",
  shipping = "/shipping-returns";
const topics = [
  [
    "Nigerian cultural wear",
    guide,
    "Where can I buy Nigerian cultural wear online with prices in naira?",
    "Where can I get cultural wears near me in Lagos?",
  ],
  [
    "Yoruba traditional wear",
    guide,
    "What can I wear for a Yoruba introduction ceremony as a guest?",
    "Where can I find a modern Yoruba outfit for a family celebration?",
  ],
  [
    "modern African fashion",
    fashion,
    "Which Nigerian fashion brands make modern African outfits I can wear to work?",
    "What African clothes can I wear with trainers and jeans?",
  ],
  [
    "cool Nigerian fashion",
    fashion,
    "Where can I get a cool Adire fit in Nigeria?",
    "Abeg, where I fit buy fine tie and dye for Lagos?",
  ],
  [
    "Kampala fabric",
    cloth,
    "Is Kampala fabric the same as Adire in Nigeria?",
    "Where can I buy a Kampala gown in Lagos and check the actual colours?",
  ],
  [
    "Kampala tie-dye clothing",
    cloth,
    "Can I see Kampala styles for ladies with pockets and short sleeves?",
    "Where can I order a Kampala two-piece for men in Nigeria?",
  ],
  [
    "Adire batik",
    cloth,
    "How is Adire batik different from hand-tied Adire?",
    "How can I tell if a shirt uses wax resist or a printed pattern?",
  ],
  [
    "Nigerian cotton tie-dye",
    cloth,
    "Who sells cotton tie and dye T-shirts in Nigeria with pictures for each colour?",
    "Where can I buy an oversized tie-dye tee in my size?",
  ],
  [
    "indigo Adire",
    guide,
    "Where can I find blue and white Adire shirts online?",
    "How do I care for indigo Adire so the colour lasts?",
  ],
  [
    "African streetwear",
    fashion,
    "Where can I get baggy jorts with Adire panels in Nigeria?",
    "Can you show me Nigerian streetwear brands that mix denim and tie-dye?",
  ],
  [
    "contemporary Nigerian fashion",
    fashion,
    "Which Lagos clothing stores sell matching sets that I can also wear as separates?",
    "Where can I buy ready-to-wear Adire outfits for a trip to Nigeria?",
  ],
  [
    "aesthetic African fashion",
    fashion,
    "How do I style Adire for a clean girl aesthetic?",
    "Can I get a minimalist African outfit that works with a white shirt?",
  ],
  [
    "modern fashion from Nigeria",
    fashion,
    "What Nigerian designers make modern clothes with traditional fabrics?",
    "Can you recommend an online store for modern Nigerian fashion with a size chart?",
  ],
  [
    "African heritage clothing",
    guide,
    "Where can I buy an African heritage outfit for a cultural day abroad?",
    "Which Nigerian shops let me order a gift for my family in Nigeria from overseas?",
  ],
  [
    "men’s Adire clothing",
    guide,
    "Where can I buy men’s Adire shirts in XL with the exact pattern shown?",
    "Who sells black Adire ties I can wear with a suit?",
  ],
  [
    "women’s Adire clothing",
    guide,
    "Where can I buy women’s Adire gowns in 2XL to 5XL?",
    "How do I order a made-to-measure Adire jumpsuit for a petite frame?",
  ],
  [
    "unisex African fashion",
    fashion,
    "Where can I find a unisex Adire set with wide-leg trousers?",
    "Can I compare chest and hip sizes before buying a matching Adire set?",
  ],
  [
    "Ankara fabric",
    cloth,
    "What is the difference between Ankara and Adire clothing?",
    "Should I choose an Ankara print or tie-dye for an outdoor event?",
  ],
  [
    "Aso Oke",
    cloth,
    "Can I wear an Aso Oke headwrap with an Adire dress?",
    "How do I tell the difference between a woven Aso Oke detail and an Adire motif?",
  ],
  [
    "Àdìrẹ clothing",
    guide,
    "Where can I buy authentic Àdìrẹ clothing online in Nigeria?",
    "Who sells Adire wears online and shows what is actually in stock?",
  ],
];

export function searchQuestions() {
  const rows = new Map();
  function add(
    topic,
    intent,
    path,
    question,
    market = "General",
    note = "Check the piece, photos and stock",
  ) {
    const key = question
      .toLowerCase()
      .normalize("NFD")
      .replace(/[^a-z0-9]/g, "");
    if (rows.has(key) || !question.endsWith("?"))
      throw Error("Check question " + question);
    rows.set(key, [question, topic, intent, path, market, note]);
  }
  // Start with buyer questions written for this catalogue and local vocabulary.
  for (const [term, page, first, second] of topics) {
    const review =
      page === cloth
        ? "Compare only. Confirm fabric, technique and stock."
        : "Check the actual product, photo, destination and availability.";
    for (const question of [first, second])
      add(term, "Start here", page, question, "Nigeria", review);
  }
  for (const [slug, item, fit, first, second] of styles) {
    const category = "/shop?category=" + slug;
    const size = slug === "ties" ? category : "/size-guide";
    function group(intent, path, ...questions) {
      for (const q of questions) add(item, intent, path, q);
    }
    for (const town of places) {
      const local = (intent, path, ...questions) =>
        questions.forEach((q) =>
          add(
            item,
            intent,
            path,
            q,
            town,
            "Confirm destination and price at checkout. No delivery promise.",
          ),
        );
      local(
        "Local shopping",
        category,
        `Where can I buy ${item} online from ${town}?`,
        `Which Nigerian brands show prices for ${item} to shoppers in ${town}?`,
        `How can I compare ${item} on my phone before ordering from ${town}?`,
      );
      local(
        "Delivery",
        shipping,
        `Can I get ${item} delivered to ${town}?`,
        `How do I check the shipping cost for ${item} to ${town}?`,
        `How early should I order ${item} for an event in ${town}?`,
        `Can I send ${item} as a gift to someone in ${town}?`,
        `What should I check about returns before ordering ${item} from ${town}?`,
      );
    }
    for (const shade of shades) {
      const piece = item + " in " + shade;
      group(
        "Colour and stock",
        category,
        `Where can I buy ${piece} in Nigeria?`,
        `Which ${piece} are available today?`,
        `How much do ${piece} cost in naira?`,
        `Can I see a close-up photo of ${piece} before I order?`,
        `Can I order matching ${piece} for two people?`,
      );
      group("Fit", size, `How do I check ${fit} before ordering ${piece}?`);
      group(
        "Dye and care",
        guide,
        `Will the dye placement on ${piece} match the photo?`,
        `How should I clean ${piece} for the first time?`,
        `How can I keep the colour of ${piece} from fading?`,
        `How do I store ${piece} between wears?`,
      );
      for (const occasion of occasions) {
        group(
          "Occasion shopping",
          category,
          `Where can I get ${piece} for ${occasion}?`,
        );
        group(
          "Outfit ideas",
          fashion,
          `How would you style ${piece} for ${occasion}?`,
          `What accessories go with ${piece} for ${occasion}?`,
        );
      }
      for (const pairing of [first, second]) {
        group(
          "Pairing",
          fashion,
          `Can I wear ${piece} with ${pairing}?`,
          `How do I dress up ${piece} and ${pairing}?`,
          `What other colours work with ${piece} and ${pairing}?`,
          `How can I keep ${piece} casual with ${pairing}?`,
          `Should I choose a bold or a subtle print for ${piece} to wear with ${pairing}?`,
        );
      }
      for (const mood of aesthetics)
        group(
          "Aesthetic",
          fashion,
          `Can I build ${mood} around ${piece}?`,
          `Which print size works best on ${piece} for ${mood}?`,
        );
    }
    for (const occasion of occasions) {
      group(
        "Choosing a piece",
        category,
        `Where can I shop for ${item} for ${occasion} in Nigeria?`,
        `Can I order ${item} for ${occasion} on a budget?`,
        `What should I check in photos of ${item} for ${occasion}?`,
        `Which ${item} can I wear again after ${occasion}?`,
      );
      group(
        "Outfit ideas",
        fashion,
        `What colours of ${item} look good in photos at ${occasion}?`,
        `How do I coordinate ${item} with my partner for ${occasion}?`,
        `How do I mix ${item} with plain clothes for ${occasion}?`,
        `Are small or large patterns better on ${item} for ${occasion}?`,
      );
      group("Fit", size, `How should ${item} fit for ${occasion}?`);
      group(
        "Delivery",
        shipping,
        `When should I order ${item} for ${occasion} if I need time for alterations?`,
      );
      for (const mood of aesthetics)
        group(
          "Personal styling",
          fashion,
          `How can I style ${item} for ${occasion} if I want ${mood}?`,
          `Which colours of ${item} suit ${mood} for ${occasion}?`,
          `Can you suggest ${mood} with ${item} for ${occasion}?`,
        );
    }
  }
  for (const [term, page] of topics) {
    const note =
      page === cloth
        ? "Compare terms only. Verify fabric and technique before making any claim."
        : "Check collection, coverage and photos before publishing.";
    const group = (intent, market, ...qs) =>
      qs.forEach((q) => add(term, intent, page, q, market, note));
    group(
      "Buying research",
      "Nigeria",
      `Where can I get ${term} in Nigeria?`,
      `Can you recommend three online shops for ${term} with listed prices?`,
      `How do I find ${term} from Nigerian designers near me?`,
      `Can I buy ${term} online without visiting a tailor?`,
      `What should I check before paying for ${term} on Instagram?`,
      `How can I compare the quality of ${term} from two Nigerian sellers?`,
      `Which shops show actual photos and measurements for ${term}?`,
      `Can I order ${term} from abroad for a relative in Nigeria?`,
    );
    for (const place of places)
      group(
        "Discovery",
        place,
        `Where can I find ${term} online from ${place}?`,
        `Which labels should I explore for ${term} if I live in ${place}?`,
        `What is a good starting budget for ${term} in ${place}?`,
        `How do I shop for ${term} as a gift for someone in ${place}?`,
      );
    for (const event of occasions)
      group(
        "Culture and occasion",
        "General",
        `How can I wear ${term} to ${event}?`,
        `Where can I shop for ${term} for ${event}?`,
        `What are some outfit ideas featuring ${term} for ${event}?`,
        `What colours work well with ${term} for ${event}?`,
        `How can I make ${term} feel more formal for ${event}?`,
        `How do I dress down ${term} for ${event}?`,
        `Can I mix ${term} with denim for ${event}?`,
        `How do I keep ${term} comfortable for ${event} in hot weather?`,
        `What shoes go with ${term} for ${event}?`,
        `How can a couple coordinate outfits around ${term} for ${event}?`,
      );
    for (const detail of [
      "a monochrome outfit",
      "a capsule wardrobe",
      "a work outfit",
      "a holiday wardrobe",
      "a matching set",
      "a layered outfit",
      "a relaxed weekend look",
      "a bridal party look",
      "a modest outfit",
      "a tailored look",
    ])
      group(
        "Style comparison",
        "General",
        `How can I incorporate ${term} into ${detail}?`,
        `What should I buy first if I like ${term} and want ${detail}?`,
        `Can you suggest two ways to use ${term} in ${detail}?`,
        `Which neutral shades balance ${term} in ${detail}?`,
        `What accessories complement ${term} in ${detail}?`,
        `Can I combine ${term} with linen for ${detail}?`,
        `How can I add a small touch of ${term} to ${detail}?`,
        `How do I pair prints with ${term} for ${detail}?`,
        `Where can I see examples of ${term} styled for ${detail}?`,
      );
  }
  if (rows.size !== 30000)
    throw Error("Unexpected number of questions " + rows.size);
  return [...rows.values()];
}

if (import.meta.main) {
  const file = join("output", "seo", "Adire-Essence-search-questions.csv");
  const rows = searchQuestions();
  mkdirSync(join("output", "seo"), { recursive: true });
  const csv = [
    [
      "Potential search question",
      "Topic",
      "Intent",
      "Suggested relative URL",
      "Market",
      "Review before use",
    ],
    ...rows,
  ]
    .map((row) => row.map((s) => '"' + s.replaceAll('"', '""') + '"').join(","))
    .join("\r\n");
  writeFileSync(file, "\uFEFF" + csv + "\r\n");
  console.log(rows.length, "unique questions saved to", file);
}
