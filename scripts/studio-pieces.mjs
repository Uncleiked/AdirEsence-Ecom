// Photos are relative to output/. The final studio edit supersedes the first tunic.
const first = "mannequin-studio-2026-12-11";
const second = "adir-studio-2026-12-17";
const skirts = "adire-skirts-and-tie-2026-12-17";
const shorts = "adire-shorts-brown-grey-2026-12-17";
const trousers = "black-adire-trousers-2026-12-17";
const jumpsuits = "adir-studio-2026-12-23-jumpsuits";
const pieces = [];
function piece(
  folder,
  views,
  name,
  category,
  color,
  description,
  customOnly = false,
) {
  pieces.push({
    folder,
    views: views.split(","),
    name,
    category,
    color,
    description,
    customOnly,
  });
}
piece(
  second,
  "00-indigo-frog-knot-black-pleat-outfit",
  "Indigo Frog-Knot & Black Pleat Set",
  "two-piece",
  "blue",
  "A boxy collared shirt with black cord fastenings and full-length black trousers. Indigo Adire peeks through each front pleat. Cap shown for styling.",
  true,
);
piece(
  second,
  "00-indigo-frog-knot-baggy-jorts",
  "Indigo Frog-Knot & Baggy Jorts Set",
  "two-piece",
  "blue",
  "Black frog knots close the short-sleeve Adire shirt. The matching inset opens into a generous pleat on each leg of the black jorts. Cap shown for styling.",
  true,
);
piece(
  second,
  "01",
  "Burgundy Garden Flare Dress",
  "gowns",
  "multicolour",
  "Indigo, burgundy and green run into one another across an easy flared silhouette.",
);
piece(
  second,
  "02",
  "Teal Bow Pocket Dress",
  "gowns",
  "multicolour",
  "A bow and practical pockets give shape to contrasting panels of teal and burgundy.",
);
piece(
  second,
  "03",
  "Mustard Contrast Pocket Dress",
  "gowns",
  "multicolour",
  "Mustard and deep burgundy meet at the statement pocket on this relaxed dress.",
);
piece(
  second,
  "04,07",
  "Orchid Bow Dress",
  "gowns",
  "multicolour",
  "Purple, golden mustard and burgundy frame a softly tied bow. See the second view for the pocket detail.",
);
piece(
  second,
  "05",
  "Festival Tier Dress",
  "gowns",
  "multicolour",
  "Gathered tiers carry shades of mustard, red and purple down the dress.",
);
piece(
  second,
  "06",
  "Palm Indigo Flare Dress",
  "gowns",
  "multicolour",
  "An indigo and green flared dress with burgundy accents and room through the skirt.",
);
piece(
  second,
  "08",
  "Indigo Geometry Pocket Dress",
  "gowns",
  "blue",
  "White geometric resist marks break up a field of indigo in this pocket dress.",
);
piece(
  second,
  "09",
  "Citrus Flared Set",
  "two-piece",
  "multicolour",
  "A matching set in orange, yellow and green with a loose, flared cut.",
);
piece(
  second,
  "10",
  "Teal Double Pocket Dress",
  "gowns",
  "multicolour",
  "Twin pockets stand out against the mustard and teal dye work.",
);
piece(
  second,
  "11",
  "Coral Tide Ruffle Maxi",
  "gowns",
  "multicolour",
  "A ruffled neckline, gathered waist and flowing skirt in coral, olive and blue.",
);
piece(
  first,
  "01",
  "Amethyst Embroidered Kaftan",
  "gowns",
  "purple",
  "A loose purple kaftan with embroidery drawing the eye to the neckline.",
);
piece(
  first,
  "02",
  "Ember & Smoke Trouser Set",
  "two-piece",
  "multicolour",
  "An orange and grey Adire top paired with coordinating trousers.",
);
piece(
  first,
  "03",
  "Ochre Bloom Kaftan",
  "gowns",
  "multicolour",
  "An easy kaftan with floral forms picked out in mustard and burgundy.",
);
piece(
  first,
  "04",
  "Burgundy Line Kaftan",
  "gowns",
  "multicolour",
  "Golden lines trace the deep burgundy cloth of this long kaftan.",
);
piece(
  first,
  "05",
  "Midnight Rose Batik Dress",
  "gowns",
  "multicolour",
  "White and pink batik marks scatter across a deep navy ground.",
);
piece(
  first,
  "06",
  "Sage Appliqué Dress",
  "gowns",
  "green",
  "Black appliqué accents bring contrast to the soft sage of this dress.",
);
piece(
  first,
  "07",
  "Hibiscus Tier Dress",
  "gowns",
  "red",
  "A red and white Adire dress with a skirt that falls in tiers.",
);
piece(
  first,
  "08",
  "Orchid Wide-Leg Set",
  "two-piece",
  "multicolour",
  "A coordinating top and wide-leg trousers in purple and mustard.",
);
piece(
  first,
  "09",
  "Lagoon Adire Set",
  "two-piece",
  "multicolour",
  "Olive and blue bring the two pieces of this multicolour set together.",
);
piece(
  first,
  "10",
  "Tangerine Kimono Set",
  "two-piece",
  "orange",
  "A belted kimono layer ties this orange and white Adire set together.",
);
piece(
  first,
  "11-royal-blue-striped-tunic-set-v2",
  "Royal Stripe Tunic Set",
  "two-piece",
  "blue",
  "A royal blue striped tunic and matching bottom with a clean front.",
);
piece(
  first,
  "12",
  "Lagoon Embroidered Kaftan",
  "gowns",
  "multicolour",
  "Embroidery echoes the blue and green tones of the dyed cloth.",
);
piece(
  first,
  "13",
  "Mosaic Patchwork Maxi",
  "gowns",
  "multicolour",
  "Different blocks of Adire come together in a full-length patchwork dress.",
);
piece(
  first,
  "14",
  "Prism Patchwork Maxi",
  "gowns",
  "multicolour",
  "Geometric panels create a shifting pattern across a long skirt.",
);
piece(
  first,
  "15",
  "Violet Sunset Maxi",
  "gowns",
  "multicolour",
  "Contrasting orange and purple panels run the length of this maxi dress.",
);
piece(
  skirts,
  "01",
  "Cocoa Tie Mini Skirt",
  "skirts",
  "brown",
  "An asymmetric hem, side ties and patch pocket in brown and cream Adire.",
);
piece(
  skirts,
  "02",
  "Ruby Buckle Wrap Midi",
  "skirts",
  "red",
  "A buckle fastens the overlapping front of this red Adire midi skirt.",
);
piece(
  skirts,
  "03",
  "Scarlet Diagonal Maxi Skirt",
  "skirts",
  "red",
  "An angled button fastening leads into a curved front split on this maxi.",
);
piece(
  skirts,
  "04",
  "Cocoa Waterfall Lace Skirt",
  "skirts",
  "brown",
  "The brown Adire overskirt falls in soft folds over a scalloped cream lace layer.",
);
piece(
  skirts,
  "05,corporate",
  "Monochrome Adire Tie",
  "ties",
  "black",
  "A black and ivory patterned tie, shown with a loose collar and with a tucked shirt. The tie is sold on its own.",
);
piece(
  shorts,
  "01",
  "Cocoa Cuffed Bermudas",
  "shorts",
  "brown",
  "Deep turn-ups finish the wide legs of these pleated Adire shorts.",
);
piece(
  shorts,
  "02",
  "Ash Wide Bermudas",
  "shorts",
  "grey",
  "Full, softly pressed legs give these grey and ivory Bermudas an easy drape.",
);
piece(
  shorts,
  "03",
  "Cocoa Layered Shorts",
  "shorts",
  "brown",
  "A second layer peeks below the cuffs of these shorter tailored shorts.",
);
piece(
  shorts,
  "04",
  "Ash Rivet Pleat Shorts",
  "shorts",
  "grey",
  "Rivets anchor the front pleats on a generously cut pair of grey Adire shorts.",
);
piece(
  shorts,
  "05",
  "Cocoa Culotte Shorts",
  "shorts",
  "brown",
  "A high waist and sweeping legs give these long shorts a skirt-like silhouette.",
);
piece(
  trousers,
  "01,04",
  "Black Adire Knife-Pleat Trousers",
  "trousers",
  "black",
  "Made to order with a structured waistband and narrow knife pleats opening into a wide leg. Cap shown for styling.",
  true,
);
piece(
  trousers,
  "02,05",
  "Black Adire Wrap-Waist Trousers",
  "trousers",
  "black",
  "A diagonal wrap tab crosses the waist of these made-to-order, wide-leg trousers. Cap shown for styling.",
  true,
);
piece(
  trousers,
  "03,06",
  "Black Adire Belted Trousers",
  "trousers",
  "black",
  "A fixed waist with belt loops and long, open pleats. Made to order. Belt and cap shown for styling.",
  true,
);
piece(
  jumpsuits,
  "01",
  "Rust, Ochre & Plum Jumpsuit",
  "jumpsuits",
  "multicolour",
  "Colour flows from rust through ochre into plum. A drawstring gathers the waist and ties finish the legs.",
);
piece(
  jumpsuits,
  "02",
  "Copper Sunburst Jumpsuit",
  "jumpsuits",
  "brown",
  "Copper and dark brown sunbursts frame the waist tie and ruched sides of this jumpsuit.",
);
export default pieces;
