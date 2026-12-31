import { pricedOptions } from "@/lib/commerce/costs";
import { client } from "@/sanity/lib/client";
import {
  FABRIC_MATERIALS_QUERY,
  FABRIC_PRODUCT_QUERY,
} from "@/lib/sanity/queries/fabrics";
import type {
  FabricMaterial,
  FabricProduct,
} from "@/lib/customization/fabrics";

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("productId");
  if (!id || !/^[A-Za-z0-9_.-]{1,128}$/.test(id))
    return Response.json({ error: "Invalid product." }, { status: 400 });
  try {
    const signal = AbortSignal.timeout(5000);
    const [product, materials] = await Promise.all([
      client.fetch<FabricProduct | null>(
        FABRIC_PRODUCT_QUERY,
        { id },
        { cache: "no-store", stega: false, signal },
      ),
      client.fetch<FabricMaterial[]>(
        FABRIC_MATERIALS_QUERY,
        {},
        { cache: "no-store", stega: false, signal },
      ),
    ]);
    if (!product)
      return Response.json({ error: "Piece unavailable." }, { status: 404 });
    return Response.json(
      { product, materials: await pricedOptions(product, materials, signal) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { error: "Fabric availability could not be checked." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
