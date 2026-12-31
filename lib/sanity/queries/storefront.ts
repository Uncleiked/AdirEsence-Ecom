import { defineQuery } from "next-sanity";

export const STOREFRONT_QUERY = defineQuery(`{
  "content": *[_type == "storefront"] | order(_updatedAt desc)[0] {
    heroHeading, heroCopy, collectionHeading, storyHeading, storyCopy,
    "storyImage": storyImage{alt, crop, hotspot, asset->{_id, url}},
    heroProduct->{catalogVisible, _id, name, "slug": slug.current, "categorySlug": category->slug.current,
      "image": images[0]{alt, crop, hotspot, asset->{_id, url}},
      "backImage": images[1]{alt, crop, hotspot, asset->{_id, url}}
    },
    featuredProducts[]->{catalogVisible,
      _id, name, "slug": slug.current, price, stock, "hasPhoto":defined(images[0].asset->url), "shirtOriginalId":shirtOriginal._ref, originalColorHex, colourMode, fitProfile, sizeStock, availableSizes, customOnly, openOrders, material, color, customizationEnabled, fabricRequiredMeters, "originalMaterialId":originalMaterial._ref,
  "previewPatternName":coalesce(originalMaterial->pattern->name, previewPattern->name),
  "previewPatternId":coalesce(originalMaterial->pattern._ref, previewPattern._ref),
      "images": images[0...4]{_key, alt, crop, hotspot, asset->{_id, url}},
      category->{_id, title, "slug": slug.current, sizingMode}
    }
  },
  "products": *[_type == "product" && catalogVisible != false && defined(slug.current)] | order(featured desc, name asc)[0...8] {
    _id, name, "slug": slug.current, price, stock, "hasPhoto":defined(images[0].asset->url), "shirtOriginalId":shirtOriginal._ref, originalColorHex, colourMode, fitProfile, sizeStock, availableSizes, customOnly, openOrders, material, color, customizationEnabled, fabricRequiredMeters, "originalMaterialId":originalMaterial._ref,
  "previewPatternName":coalesce(originalMaterial->pattern->name, previewPattern->name),
  "previewPatternId":coalesce(originalMaterial->pattern._ref, previewPattern._ref),
    "images": images[0...4]{_key, alt, crop, hotspot, asset->{_id, url}},
    category->{_id, title, "slug": slug.current, sizingMode}
  },
  "categories": *[_type == "category"] | order(title asc) {
    _id, title, "slug": slug.current, "image": coalesce(image, *[_type=="product" && catalogVisible!=false && category._ref==^._id][0].images[0]){crop, hotspot, asset->{_id, url}}
  },
  "about": *[_type == "about"] | order(_updatedAt desc)[0] {title, description, "image": image.asset->url}
}`);

export const CUSTOMER_CARE_PAGE_QUERY =
  defineQuery(`*[_type == "customerCare" && page == $page] | order(_updatedAt desc)[0] {
  title, introduction, sections[]{_key, heading, body}, seoDescription
}`);

export const SITEMAP_PRODUCTS_QUERY =
  defineQuery(`*[_type == "product" && catalogVisible != false && defined(slug.current)] {
  "slug": slug.current, "category": category->slug.current, _updatedAt
}`);
