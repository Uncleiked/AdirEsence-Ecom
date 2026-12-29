import { defineQuery } from "next-sanity";

export const FABRIC_MATERIALS_QUERY =
  defineQuery(`*[_type == "fabricMaterial"] | order(pattern->sortOrder asc, colorName asc) {
  _id, _rev, name, colorName, colorHex, stockMeters, stockYards, "enabled": coalesce(enabled, false),
  pattern->{_id, name, "slug": slug.current, "textureUrl": texture.asset->url, "enabled": coalesce(enabled, false)}
}`);

export const FABRIC_PRODUCT_QUERY =
  defineQuery(`*[_type == "product" && _id == $id && catalogVisible != false][0]{
  _id, name, "slug":slug.current, colourMode, fitProfile, category->{"slug":slug.current,sizingMode}, sampleSize, catalogVisible, customizationEnabled, fabricRequiredMeters, originalColorHex, color, material, price, stock, sizeStock, customOnly, openOrders, availableSizes, "originalMaterialId": originalMaterial._ref,
"previewPatternName": coalesce(originalMaterial->pattern->name,previewPattern->name),
"previewPatternId": coalesce(originalMaterial->pattern._ref,previewPattern._ref)
}`);
