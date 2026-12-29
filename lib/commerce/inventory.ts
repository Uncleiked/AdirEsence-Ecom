import "server-only";
import { shirtStockIssue, lowShirtSizes } from "./shirt-stock";
import { garmentPolicy } from "./garment-policy";
import { costSheet } from "./costs";
import { requireAdminAccess } from "@/sanity/lib/auth";
import { writeClient } from "@/sanity/lib/client";
import { FABRIC_MATERIALS_QUERY } from "@/lib/sanity/queries/fabrics";
import type { FabricMaterial } from "@/lib/customization/fabrics";
import type { AdminProductSummary } from "@/sanity/lib/admin-queries";
export function setupIssues(product: AdminProductSummary) {
  const policy = garmentPolicy({ slug: product.categorySlug });
  const issues: string[] = [];
  if (!product.categorySlug) issues.push("Category");
  if (policy.shirt && !product.imageUrl) issues.push("Shirt photo");
  if (policy.shirt && shirtStockIssue(product)) issues.push("Size counts");
  if (!policy.shirt && !product.originalMaterialId) issues.push("Photo fabric");
  if (
    policy.top &&
    !policy.shirt &&
    !(
      product.availableSizes?.length ||
      (product.availableSizes == null &&
        Object.values(product.sizeStock ?? {}).some((n) => n > 0))
    )
  )
    issues.push("Sizes");
  if (policy.madeToOrder || (!policy.readyOnly && product.customOnly)) {
    if (!product.customizationEnabled || !product.fabricRequiredMeters)
      issues.push("Cut and costs");
  } else if (!product.price) issues.push("Retail price");
  return issues;
}
export function selectProducts(
  products: AdminProductSummary[],
  q: string,
  filter?: string,
) {
  const search = q.trim().toLowerCase();
  return products.filter((product) => {
    if ((filter === "hidden") !== (product.catalogVisible === false))
      return false;
    if (filter === "unpriced" && product.price) return false;
    const policy = garmentPolicy({ slug: product.categorySlug });
    if (filter === "restock" && !lowShirtSizes(product).length) return false;
    if (filter === "setup" && !setupIssues(product).length) return false;
    if (
      filter === "custom" &&
      (policy.readyOnly || !(policy.madeToOrder || product.customOnly))
    )
      return false;
    if (
      filter === "low-stock" &&
      (!product.price ||
        policy.madeToOrder ||
        (!policy.readyOnly && product.customOnly) ||
        (product.stock ?? 0) > 5)
    )
      return false;
    if (!search) return true;
    return [product.name, product.slug, product.category, product.color]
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
