import { defineQuery } from "next-sanity";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants/stock";

// ============================================
// Shared Query Fragments (DRY)
// ============================================

/** Common filter conditions for product filtering */
const PRODUCT_FILTER_CONDITIONS = `
  _type == "product" && catalogVisible != false
  && ($categorySlug == "" || category->slug.current == $categorySlug
    || ($categorySlug == "bottoms" && category->slug.current in ["trousers","skirts","shorts","jorts","jeans","leggings","joggers","pants","denim-shorts","culottes"])
    || ($categorySlug == "tops" && category->slug.current in ["shirts","t-shirts","round-necks","round-neck","roundnecks","roundneck","tees","tshirts","corsets","blouses","tank-tops","singlets","jackets","hoodies"])
    || ($categorySlug == "accessories" && category->slug.current in ["ties","hats","caps","bags","scarves","belts"]))
  && ($material == "" || material == $material)
  && ($searchQuery == "" || name match $searchQuery + "*" || description match $searchQuery + "*")
`;

/** Projection for filtered product lists (includes multiple images for hover) */
const FILTERED_PRODUCT_PROJECTION = `{
  _id,
  name,
  "slug": slug.current,
  price,
  "images": images[0...4]{
    _key,
    alt,
    crop,
    hotspot,
    asset->{
      _id,
      url
    }
  },
  category->{
    _id,
    title,
    "slug": slug.current,
    sizingMode
  },
  material,
  color,
  "hasPhoto":defined(images[0].asset->url), "shirtOriginalId":shirtOriginal._ref,
  stock, colourMode, fitProfile, sizeStock, availableSizes, originalColorHex, customOnly, openOrders, customizationEnabled, fabricRequiredMeters, "originalMaterialId":originalMaterial._ref,
  "previewPatternName":coalesce(originalMaterial->pattern->name, previewPattern->name),
  "previewPatternId":coalesce(originalMaterial->pattern._ref, previewPattern._ref)
}`;

/** Scoring for relevance-based search */
const RELEVANCE_SCORE = `score(
  boost(name match $searchQuery + "*", 3),
  boost(description match $searchQuery + "*", 1)
)`;

// ============================================
// All Products Query
// ============================================

/**
 * Get all products with category expanded
 * Used on landing page
 */
export const ALL_PRODUCTS_QUERY = defineQuery(`*[
  _type == "product" && catalogVisible != false
] | order(name asc) {
  _id,
  name,
  "slug": slug.current,
  description,
  price,
  "images": images[]{
    _key,
    alt,
    crop,
    asset->{
      _id,
      url
    },
    hotspot
  },
  category->{
    _id,
    title,
    "slug": slug.current,
    sizingMode
  },
  material,
  color,
  dimensions,
  stock,
  featured,
  assemblyRequired
}`);

/**
 * Get featured products for homepage carousel
 */
export const FEATURED_PRODUCTS_QUERY = defineQuery(`*[
  _type == "product" && catalogVisible != false
  && featured == true
  && (stock > 0 || (customizationEnabled && fabricRequiredMeters > 0))
] | order((name match "*adire*") desc, name asc) [0...6] {
  _id,
  name,
  "slug": slug.current,
  description,
  price,
  "images": images[]{
    _key,
    alt,
    crop,
    asset->{
      _id,
      url
    },
    hotspot
  },
  category->{
    _id,
    title,
    "slug": slug.current,
    sizingMode
  },
  "hasPhoto":defined(images[0].asset->url), "shirtOriginalId":shirtOriginal._ref,
  stock, colourMode, fitProfile, sizeStock, availableSizes, originalColorHex, customOnly, openOrders, customizationEnabled, fabricRequiredMeters, "originalMaterialId":originalMaterial._ref,
  "previewPatternName":coalesce(originalMaterial->pattern->name, previewPattern->name),
  "previewPatternId":coalesce(originalMaterial->pattern._ref, previewPattern._ref)
}`);

/**
 * Get products by category slug
 */
export const PRODUCTS_BY_CATEGORY_QUERY = defineQuery(`*[
  _type == "product" && catalogVisible != false
  && category->slug.current == $categorySlug
] | order(name asc) {
  _id,
  name,
  "slug": slug.current,
  price,
  "image": images[0]{
    alt,
    crop,
    asset->{
      _id,
      url
    },
    hotspot
  },
  category->{
    _id,
    title,
    "slug": slug.current,
    sizingMode
  },
  material,
  color,
  stock
}`);

/**
 * Get single product by slug
 * Used on product detail page
 */
export const PRODUCT_BY_SLUG_QUERY = defineQuery(`*[
  _type == "product" && catalogVisible != false
  && slug.current == $slug
][0] {
  _id,
  name,
  "slug": slug.current,
  description,
  details[]{_key, label, value},
  "hasPhoto":defined(images[0].asset->url), "shirtOriginalId":shirtOriginal._ref,
  colourMode, fitProfile, availableSizes, customOnly, openOrders, sizeStock,
  sizeAndFit,
  careInstructions,
  shippingInformation,
  returnsInformation,
  sku,
  catalogVisible,
  customizationEnabled,
  fabricRequiredMeters,
  "originalMaterialId": originalMaterial._ref,
"previewPatternName": coalesce(originalMaterial->pattern->name,previewPattern->name),
"previewPatternId": coalesce(originalMaterial->pattern._ref,previewPattern._ref),
  originalColorHex,
  seo{title, description},
  sampleSize,
  "shirtColours": *[_type == "product" && catalogVisible != false && defined(slug.current)
    && category._ref == ^.category._ref && _id != ^._id
    && (_id == ^.shirtOriginal._ref || shirtOriginal._ref == coalesce(^.shirtOriginal._ref, ^._id)
      || _id in ^.colourVariants[]._ref || ^._id in colourVariants[]._ref)
  ] | order(color asc) {
    _id, name, "slug":slug.current, color, "shirtOriginalId":shirtOriginal._ref, price, stock, sizeStock, availableSizes,
    "hasPhoto":defined(images[0].asset->url), "imageUrl":images[0].asset->url
  },
  "colourVariants": *[_type == "product" && _id in ^.colourVariants[]._ref && catalogVisible != false && defined(slug.current)]{
    _id, name, "slug": slug.current, color, colourMode, sampleSize, stock, sizeStock, availableSizes, price, catalogVisible,
    "categorySlug": category->slug.current,
    "originalMaterialId": originalMaterial._ref,
    "previewPatternId": coalesce(originalMaterial->pattern._ref,previewPattern._ref),
    "image": images[0]{_key, alt, crop, hotspot, photoSize, "photoMaterialId":photoMaterial._ref, asset->{_id, url}}
  },
  price,
  "images": images[]{
    _key, photoSize, "photoMaterialId":photoMaterial._ref,
    alt,
    crop,
    asset->{
      _id,
      url
    },
    hotspot
  },
  category->{
    _id,
    title,
    "slug": slug.current,
    sizingMode
  },
  material,
  color,
  dimensions,
  stock,
  featured,
  assemblyRequired
}`);

// ============================================
// Search & Filter Queries (Server-Side)
// Uses GROQ score() for relevance ranking
// ============================================

/**
 * Search products with relevance scoring
 * Uses score() + boost() for better ranking
 * Orders by relevance score descending
 */
export const SEARCH_PRODUCTS_QUERY = defineQuery(`*[
  _type == "product" && catalogVisible != false
  && (
    name match $searchQuery + "*"
    || description match $searchQuery + "*"
  )
] | score(
  boost(name match $searchQuery + "*", 3),
  boost(description match $searchQuery + "*", 1)
) | order(_score desc) {
  _id,
  _score,
  name,
  "slug": slug.current,
  price,
  "image": images[0]{
    alt,
    crop,
    asset->{
      _id,
      url
    },
    hotspot
  },
  category->{
    _id,
    title,
    "slug": slug.current
  },
  material,
  color,
  stock
}`);

/**
 * Filter products - ordered by name (A-Z)
 * Returns up to 4 images for hover preview in product cards
 */
export const FILTER_PRODUCTS_BY_NAME_QUERY = defineQuery(
  `*[${PRODUCT_FILTER_CONDITIONS}] | order(name asc) ${FILTERED_PRODUCT_PROJECTION}`,
);

/**
 * Filter products - ordered by relevance (when searching)
 * Uses score() for search term matching
 * Returns up to 4 images for hover preview in product cards
 */
export const FILTER_PRODUCTS_BY_RELEVANCE_QUERY = defineQuery(
  `*[${PRODUCT_FILTER_CONDITIONS}] | ${RELEVANCE_SCORE} | order(_score desc, name asc) ${FILTERED_PRODUCT_PROJECTION}`,
);

/**
 * Get products by IDs (for cart/checkout)
 */
export const PRODUCTS_BY_IDS_QUERY = defineQuery(`*[
  _type == "product" && catalogVisible != false
  && _id in $ids
] {
  _id,
  name,
  "slug": slug.current,
  price,
  "image": images[0]{
    alt,
    crop,
    asset->{
      _id,
      url
    },
    hotspot
  },
  stock,
  "hasPhoto":defined(images[0].asset->url), "shirtOriginalId":shirtOriginal._ref,
  colourMode, fitProfile, availableSizes, customOnly, openOrders, sizeStock, color, shippingGrams, hsCode,
  catalogVisible,
  customizationEnabled,
  fabricRequiredMeters,
  originalColorHex,
  "originalMaterialId": originalMaterial._ref,
"previewPatternName": coalesce(originalMaterial->pattern->name,previewPattern->name),
"previewPatternId": coalesce(originalMaterial->pattern._ref,previewPattern._ref),
  category->{
    "slug": slug.current,
    sizingMode
  }
}`);

export const RELATED_PRODUCTS_QUERY = defineQuery(
  `*[_type == "product" && catalogVisible != false && _id != $id && defined(slug.current) && ($adireOnly == false || name match "*adire*")] | order((category._ref == $categoryId) desc, featured desc, name asc)[0...4] ${FILTERED_PRODUCT_PROJECTION}`,
);

export const WISHLIST_PRODUCTS_QUERY = defineQuery(
  `*[_type == "product" && catalogVisible != false && _id in $ids && defined(slug.current)] ${FILTERED_PRODUCT_PROJECTION}`,
);

/**
 * Get low stock products (admin)
 * Uses LOW_STOCK_THRESHOLD constant for consistency
 */
export const LOW_STOCK_PRODUCTS_QUERY = defineQuery(`*[
  _type == "product" && catalogVisible != false
  && stock > 0
  && stock <= ${LOW_STOCK_THRESHOLD}
] | order(stock asc) {
  _id,
  name,
  "slug": slug.current,
  stock,
  "image": images[0]{
    alt,
    crop,
    asset->{
      _id,
      url
    }
  }
}`);

/**
 * Get out of stock products (admin)
 */
export const OUT_OF_STOCK_PRODUCTS_QUERY = defineQuery(`*[
  _type == "product" && catalogVisible != false
  && stock == 0
] | order(name asc) {
  _id,
  name,
  "slug": slug.current,
  "image": images[0]{
    alt,
    crop,
    asset->{
      _id,
      url
    }
  }
}`);

// ============================================
// AI Shopping Assistant Query
// Uses score() + boost() with all filters for AI agent
// ============================================

/**
 * Search products for AI shopping assistant
 * Full-featured search with all filters and product details
 */
export const AI_SEARCH_PRODUCTS_QUERY = defineQuery(`*[
  _type == "product" && catalogVisible != false
  && (name match "*adire*" || category->slug.current in ["shirts", "trousers", "shorts", "jorts", "skirts", "two-piece", "ties", "gowns", "corsets","jumpsuits","hats","caps","t-shirts"])
  && (
    $searchQuery == ""
    || name match $searchQuery + "*"
    || description match $searchQuery + "*"
    || category->title match $searchQuery + "*"
  )
  && ($categorySlug == "" || category->slug.current == $categorySlug
    || ($categorySlug == "bottoms" && category->slug.current in ["trousers","skirts","shorts","jorts","jeans","leggings","joggers","pants","denim-shorts","culottes"])
    || ($categorySlug == "tops" && category->slug.current in ["shirts","t-shirts","round-necks","round-neck","roundnecks","roundneck","tees","tshirts","corsets","blouses","tank-tops","singlets","jackets","hoodies"])
    || ($categorySlug == "accessories" && category->slug.current in ["ties","hats","caps","bags","scarves","belts"]))
  && ($material == "" || material == $material)
] | order(name asc) {
  _id,
  name,
  "slug": slug.current,
  description,
  price,
  "image": images[0]{
    alt,
    crop,
    asset->{
      _id,
      url
    }
  },
  category->{
    _id,
    title,
    "slug": slug.current,
    sizingMode
  },
  material,
  color,
  dimensions,
  "hasPhoto":defined(images[0].asset->url), "shirtOriginalId":shirtOriginal._ref,
  stock, colourMode, fitProfile, sizeStock, availableSizes, originalColorHex, customOnly, openOrders, customizationEnabled, fabricRequiredMeters, "originalMaterialId":originalMaterial._ref,
  "previewPatternName":coalesce(originalMaterial->pattern->name, previewPattern->name),
  "previewPatternId":coalesce(originalMaterial->pattern._ref, previewPattern._ref),
  featured,
  assemblyRequired
}`);
