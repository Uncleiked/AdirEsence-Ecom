import { tool } from "ai";
import { z } from "zod";
import { client } from "@/sanity/lib/client";
import { AI_SEARCH_PRODUCTS_QUERY } from "@/lib/sanity/queries/products";
import { filterCollection } from "@/lib/commerce/collection";
import { collectionFabrics } from "@/lib/commerce/costs";
import { formatPrice } from "@/lib/utils";
import { productImage } from "@/lib/storefront";
import { getStockStatus, getStockMessage } from "@/lib/constants/stock";
import { MATERIAL_VALUES, COLOR_VALUES } from "@/lib/constants/filters";
import type { AI_SEARCH_PRODUCTS_QUERY_RESULT } from "@/sanity.types";
import type { SearchProduct } from "@/lib/ai/types";

const productSearchSchema = z.object({
  query: z
    .string()
    .optional()
    .default("")
    .describe(
      "Search words for Adire clothing or accessories, for example 'jorts', 'shirt' or 'Adire'. Leave empty to browse a category.",
    ),
  category: z
    .string()
    .optional()
    .default("")
    .describe(
      "Use bottoms, tops, accessories, shirts, t-shirts, trousers, shorts, jorts, skirts, two-piece, ties, caps, hats, gowns, jumpsuits or corsets. Leave empty for all clothing.",
    ),
  material: z
    .enum(["any", ...MATERIAL_VALUES])
    .optional()
    .default("any")
    .describe("Filter by material type. Use 'any' for no filter."),
  color: z
    .enum(["any", ...COLOR_VALUES])
    .optional()
    .default("any")
    .describe("Filter by color. Use 'any' for no filter."),
  minPrice: z
    .number()
    .optional()
    .default(0)
    .describe("Minimum price in NGN (e.g., 100000)"),
  maxPrice: z
    .number()
    .optional()
    .default(0)
    .describe("Maximum price in NGN (e.g., 500000). Use 0 for no maximum."),
});

export const searchProductsTool = tool({
  description:
    "Search the real AdirEssence clothing and accessories catalog by name, garment category, material, colour and NGN price. Returns product links and actual stock availability.",
  inputSchema: productSearchSchema,
  execute: async ({ query, category, material, color, minPrice, maxPrice }) => {
    // Normalize "any" sentinel values to empty strings for Sanity query
    const normalizedMaterial = material === "any" ? "" : (material ?? "");
    const normalizedColor = color === "any" ? "" : (color ?? "");

    console.log("[SearchProducts] Query received:", {
      query,
      category,
      material: normalizedMaterial,
      color: normalizedColor,
      minPrice,
      maxPrice,
    });

    try {
      const matches = await client.fetch<AI_SEARCH_PRODUCTS_QUERY_RESULT>(
        AI_SEARCH_PRODUCTS_QUERY,
        {
          searchQuery: (query || "").trim().replace(/\bjorts\b/gi, "jort"),
          categorySlug: category || "",
          material: normalizedMaterial,
        },
        { perspective: "published", stega: false },
      );

      const products = filterCollection(
        matches,
        await collectionFabrics(matches),
        { colour: normalizedColor, minPrice, maxPrice },
      ).slice(0, 20);

      if (products.length === 0) {
        return {
          found: false,
          message:
            "No products found matching your criteria. Try different search terms or filters.",
          products: [],
          filters: {
            query,
            category,
            material,
            color,
            minPrice,
            maxPrice,
          },
        };
      }

      // Format the results with stock status for the AI to communicate
      const formattedProducts: SearchProduct[] = products.map((product) => {
        const { offer } = product;
        return {
          id: product._id,
          name: product.name ?? null,
          slug: product.slug ?? null,
          description: product.description ?? null,
          price: offer.price ?? null,
          priceFormatted: offer.price
            ? (offer.variable ? "From " : "") + formatPrice(offer.price)
            : null,
          category: product.category?.title ?? null,
          categorySlug: product.category?.slug ?? null,
          material: product.previewPatternName || product.material || null,
          color: product.color ?? null,
          dimensions: product.dimensions ?? null,
          stockCount: offer.finished ? (product.stock ?? 0) : 0,
          stockStatus: !offer.price
            ? "out_of_stock"
            : offer.tailored
              ? "made_to_order"
              : offer.finished
                ? getStockStatus(product.stock)
                : "unknown",
          stockMessage: !offer.price
            ? "Not available"
            : offer.tailored
              ? "Available made to order."
              : offer.finished
                ? getStockMessage(product.stock)
                : "Available in selected colours.",
          featured: product.featured ?? false,
          assemblyRequired: product.assemblyRequired ?? false,
          imageUrl: productImage(product.image, 600) ?? null,
          productUrl: product.slug ? `/shop/products/${product.slug}` : null,
        };
      });

      return {
        found: true,
        message: `Found ${products.length} product${products.length === 1 ? "" : "s"} matching your search.`,
        totalResults: products.length,
        products: formattedProducts,
        filters: {
          query,
          category,
          material,
          color,
          minPrice,
          maxPrice,
        },
      };
    } catch (error) {
      console.error("[SearchProducts] Error:", error);
      return {
        found: false,
        message: "An error occurred while searching for products.",
        products: [],
        error: error instanceof Error ? error.message : "Unknown error",
        filters: {
          query,
          category,
          material,
          color,
          minPrice,
          maxPrice,
        },
      };
    }
  },
});
