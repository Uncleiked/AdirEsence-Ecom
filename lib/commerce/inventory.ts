import "server-only";
import { costSheet } from "./costs";
import { requireAdminAccess } from "@/sanity/lib/auth";
import { writeClient } from "@/sanity/lib/client";
import { FABRIC_MATERIALS_QUERY } from "@/lib/sanity/queries/fabrics";
import type { FabricMaterial } from "@/lib/customization/fabrics";
import type { AdminProductSummary } from "@/sanity/lib/admin-queries";
export function selectProducts(
  products: AdminProductSummary[],
  q: string,
  filter?: string,
) {
  const search = q.trim().toLowerCase();
  return products.filter((product) => {
    if ((filter === "hidden") !== (product.catalogVisible === false))
      return false;
    if (filter === "requests" && product.price) return false;
    if (filter === "custom" && !product.customOnly) return false;
    if (
      filter === "low-stock" &&
      (!product.price ||
        (product.customOnly && product.openOrders) ||
        (product.stock ?? 0) > 5)
    )
      return false;
    if (!search) return true;
    return [product.name, product.slug, product.category]
      .filter(Boolean)
      .some((value) => value!.toLowerCase().includes(search));
  });
}
export async function fabricInventory() {
  await requireAdminAccess();
  const [materials, patterns] = await Promise.all([
    writeClient.fetch<FabricMaterial[]>(
      FABRIC_MATERIALS_QUERY,
      {},
      { cache: "no-store" },
    ),
    writeClient.fetch<
      { _id: string; _rev: string; name: string; enabled: boolean }[]
    >(
      '*[_type=="fabricPattern"]|order(enabled desc,name){_id,_rev,name,"enabled":coalesce(enabled,false)}',
      {},
      { cache: "no-store" },
    ),
  ]);
  const costs = await costSheet(materials.map((m) => m._id).filter(Boolean));
  return {
    materials: materials.map((m) => ({
      ...m,
      bundlePrice: costs.get(m._id)?.bundlePrice,
      bundleYards: costs.get(m._id)?.bundleYards,
    })),
    patterns,
  };
}
