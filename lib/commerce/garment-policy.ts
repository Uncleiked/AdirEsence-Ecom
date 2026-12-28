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
  const dress = /(^|-)(dresses|dress|gowns?)(-|$)/.test(slug);
  const corset = !dress && /(^|-)corsets?$/.test(slug);
  const top =
    !dress &&
    (groupFor(slug)?.slug === "tops" ||
      corset ||
      /(^|-)(tops?|t?shirts?|tees?|blouses?|singlets?|hoodies?|jackets?)$/.test(
        slug,
      ));
  return { top, dress, corset, singleFabric: top || dress };
}
