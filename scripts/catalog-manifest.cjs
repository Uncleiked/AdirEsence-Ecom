const patterns = [
  ["stone-resist", "Stone resist"],
  ["sunburst-lines", "Sunburst lines"],
  ["star-lattice", "Star lattice"],
  ["fine-trellis", "Fine trellis"],
  ["festival-ripple", "Festival ripple"],
  ["chevron-weave", "Chevron weave"],
  ["split-sunburst", "Split sunburst"],
  ["golden-cloud", "Golden cloud"],
].map(([slug, name]) => ({
  _id: `fabric-pattern-${slug}`,
  slug,
  name,
  file: `public/catalog/patterns/${slug}.png`,
}));
const colors = [
  ["blue", "Blue", "#24528b"],
  ["black", "Black", "#17191c"],
  ["red", "Red", "#b42938"],
  ["yellow", "Yellow", "#e0aa32"],
  ["brown", "Brown", "#79513b"],
  ["green", "Green", "#28634a"],
  ["orange", "Orange", "#dc7830"],
  ["purple", "Purple", "#78478e"],
].map(([slug, name, hex]) => ({ slug, name, hex }));
const existing = [
  {
    id: "product-four-poster-bed",
    name: "Stone Adire Jorts",
    slug: "adire-jort",
    pattern: "stone-resist",
    color: "blue",
    hex: "#24528b",
    description:
      "Relaxed jorts with a drawstring waistband, side pockets and an organic stone-resist pattern.",
  },
  {
    id: "product-arc-floor-lamp",
    name: "Forest Adire Cargo Trousers",
    slug: "adire-cargo-pants",
    pattern: "stone-resist",
    color: "green",
    hex: "#28634a",
    description:
      "Drawstring cargo trousers with utility pockets and a green-and-white stone-resist pattern.",
  },
  {
    id: "product-ergonomic-office-chair",
    name: "Sunburst Adire Shirt",
    slug: "adire-shirt",
    pattern: "split-sunburst",
    color: "multicolor",
    description:
      "A collared button-front shirt with long sleeves and contrasting red and olive sunburst-dyed panels.",
  },
  {
    id: "product-leather-accent-chair",
    name: "Golden Dip Adire Shirt",
    slug: "vintage-adire-shirt",
    pattern: "golden-cloud",
    color: "multicolor",
    description:
      "A long-sleeve collared shirt with a brown cloud-resist upper panel and a golden-yellow dip-dyed lower panel.",
  },
  {
    id: "product-leather-chesterfield",
    name: "Stone Adire Wrap Skirt",
    slug: "adire-skirt",
    pattern: "stone-resist",
    color: "red",
    hex: "#b42938",
    description:
      "A wrap skirt with a side tie, fringed edge and red-and-white stone-resist markings.",
  },
  {
    id: "product-industrial-bookshelf",
    name: "Heritage Adire Two-Piece",
    slug: "adire-piece",
    pattern: "stone-resist",
    color: "multicolor",
    description:
      "An Adire two-piece with a coordinating stone-resist pattern and contrasting dark panels.",
  },
  {
    id: "product-marble-coffee-table",
    name: "Stone Adire Tie",
    slug: "adire-tie",
    pattern: "stone-resist",
    color: "black",
    hex: "#17191c",
    description:
      "A patterned necktie with black-and-white stone-resist markings.",
  },
];
const additions = [
  {
    slug: "sunrise-pocket-gown",
    name: "Sunrise Adire Pocket Gown",
    category: "gowns",
    pattern: "sunburst-lines",
    color: "yellow",
    hex: "#e0aa32",
    file: "public/catalog/gowns/sunrise-pocket-gown.png",
    description:
      "A strappy A-line gown with roomy patch pockets, fine resist lines and golden sunburst motifs.",
  },
  {
    slug: "starfall-kaftan-gown",
    name: "Starfall Adire Kaftan Gown",
    category: "gowns",
    pattern: "star-lattice",
    color: "red",
    hex: "#b42938",
    file: "public/catalog/gowns/starfall-kaftan-gown.png",
    description:
      "A short-sleeve V-neck kaftan gown with burgundy linear resist marks and a bold star-lattice lower panel.",
  },
  {
    slug: "dara-pocket-gown",
    name: "Dara Adire Pocket Gown",
    category: "gowns",
    pattern: "fine-trellis",
    color: "yellow",
    hex: "#e0aa32",
    file: "public/catalog/gowns/dara-pocket-gown.png",
    description:
      "An easy strappy gown with rounded patch pockets and contrasting golden trellis and sunburst panels.",
  },
  {
    slug: "festival-pocket-gown",
    name: "Festival Adire Pocket Gown",
    category: "gowns",
    pattern: "festival-ripple",
    color: "multicolor",
    file: "public/catalog/gowns/festival-pocket-gown.png",
    description:
      "A sleeveless square-neck gown with red, violet and yellow resist-dyed ripples and contrasting ruffled pockets.",
  },
  {
    slug: "crosscurrent-gown",
    name: "Crosscurrent Adire Gown",
    category: "gowns",
    pattern: "chevron-weave",
    color: "multicolor",
    file: "public/catalog/gowns/crosscurrent-gown.png",
    description:
      "A short-sleeve gown with green, red and indigo chevrons and contrasting neckline and sleeve trims.",
  },
  {
    slug: "contour-adire-corset",
    name: "Contour Adire Corset",
    category: "corsets",
    pattern: "stone-resist",
    color: "blue",
    hex: "#24528b",
    file: "public/catalog/corsets/contour-adire-corset.png",
    description:
      "A structured corset-top design with wide straps, a sweetheart neckline and indigo stone-resist panels. Contact us to confirm pricing, availability and fit.",
  },
  {
    slug: "lattice-lace-up-corset",
    name: "Lattice Lace-Up Adire Corset",
    category: "corsets",
    pattern: "star-lattice",
    color: "red",
    hex: "#b42938",
    file: "public/catalog/corsets/lattice-lace-up-corset.png",
    description:
      "A square-neck corset-top design with wide straps, front lacing and burgundy star-lattice fabric. Contact us to confirm pricing, availability and fit.",
  },
];
const archiveIds = [
  "product-glass-side-table",
  "product-industrial-console",
  "product-media-console",
  "product-minimalist-white-sofa",
  "product-modular-shelving",
  "product-nordic-grey-sofa",
  "product-oak-dining-chair",
  "product-oak-platform-bed",
  "product-oak-wardrobe",
  "product-pendant-cluster",
  "product-rattan-lounge-chair",
  "product-table-lamp-ceramic",
  "product-upholstered-bed-frame",
  "product-velvet-emerald-sofa",
  "product-wall-sconce",
  "product-walnut-dining-table",
];
module.exports = { patterns, colors, existing, additions, archiveIds };
