"use server";
import { client } from "@/sanity/lib/client";
import { WISHLIST_PRODUCTS_QUERY } from "@/lib/sanity/queries/products";
export async function getSavedProducts(ids: string[]) {
  if (
    !Array.isArray(ids) ||
    ids.length > 100 ||
    ids.some(
      (id) => typeof id !== "string" || !/^[a-zA-Z0-9_.-]{1,128}$/.test(id),
    )
  )
    throw new Error("Invalid saved pieces");
  if (!ids.length) return [];
  return client.fetch(WISHLIST_PRODUCTS_QUERY, { ids: [...new Set(ids)] });
}
