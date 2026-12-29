import { groupFor } from "./categories.ts";

export type GarmentCategory = {
  slug?: string | null;
  sizingMode?: string | null;
};

// Use the catalogue category, never the name of a look or a flag from the cart.
// A shirt dress needs a hem measurement, so dresses take precedence.
export function garmentPolicy(category?: GarmentCategory | null) {
  const slug =
    category?.slug
      ?.trim()
      .toLowerCase()
      .replace(/[\s_]+/g, "-") || "";
  const twoPiece =
    /(^|-)((two|2)-?pieces?|co-?ords?|matching-sets?|sets?)(-|$)/.test(slug);
  const jumpsuit = !twoPiece && /(^|-)(jump-?suits?|rompers?)(-|$)/.test(slug);
  const dress =
    !twoPiece && !jumpsuit && /(^|-)(dresses|dress|gowns?)(-|$)/.test(slug);
  const trousers =
    !twoPiece &&
    !jumpsuit &&
    !dress &&
    /(^|-)(trousers?|pants?|jeans|joggers?)(-|$)/.test(slug);
  const corset = /(^|-)corsets?(-|$)/.test(slug);
  const madeToOrder = twoPiece || jumpsuit || dress || trousers || corset;
  const shirt =
    !madeToOrder &&
    /(^|-)(t-?shirts?|shirts?|tees?|round-?necks?|crew-?necks?)(-|$)/.test(
      slug,
    );
  const top =
    !madeToOrder &&
    (groupFor(slug)?.slug === "tops" ||
      shirt ||
      /(^|-)(tops?|t?shirts?|tees?|blouses?|singlets?|hoodies?|jackets?)$/.test(
        slug,
      ));
  const accessory =
    !madeToOrder &&
    !top &&
    (groupFor(slug)?.slug === "accessories" ||
      /(^|-)(accessory|ties?|hats?|caps?|belts?|scarves|scarf|bags?)$/.test(
        slug,
      ));
  return {
    top,
    shirt,
    dress,
    corset,
    accessory,
    twoPiece,
    jumpsuit,
    trousers,
    madeToOrder,
    readyOnly: top || accessory,
    singleFabric: true,
  };
}

export const fitProfiles = ["women", "men", "unisex"] as const;
export type FitProfile = (typeof fitProfiles)[number];
export const colourModes = ["fixed", "options"] as const;
export function fixedDesign(product: {
  colourMode?: string | null;
  color?: string | null;
}) {
  if (product.colourMode === "options") return false;
  return (
    product.colourMode === "fixed" ||
    /^(multi([ -]?colou?r(ed)?)?|mixed)$/i.test(product.color?.trim() || "")
  );
}
export function fitFor(
  category?: GarmentCategory | null,
  profile?: string | null,
): FitProfile {
  if (profile === "men" || profile === "women" || profile === "unisex")
    return profile;
  const policy = garmentPolicy(category);
  return policy.dress ||
    policy.jumpsuit ||
    policy.corset ||
    category?.slug === "skirts"
    ? "women"
    : "unisex";
}
export function fulfilmentLabel(category?: GarmentCategory | null) {
  const p = garmentPolicy(category);
  return p.top
    ? "Finished stock · listed sizes only"
    : p.accessory
      ? "Ready accessory · one size"
      : p.madeToOrder
        ? "Made to order · height required"
        : "Ready stock or made to order";
}
