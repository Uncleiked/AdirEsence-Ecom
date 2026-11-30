import { productTextureUpstream } from "@/lib/product-texture";
import { projectId, dataset } from "@/sanity/env";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ asset: string }> },
) {
  const { asset } = await params;
  const upstream = productTextureUpstream(
    asset,
    new URL(request.url).searchParams.get("rect"),
    projectId,
    dataset,
  );
  if (!upstream) return new Response(null, { status: 400 });
  try {
    const response = await fetch(upstream, {
      next: { revalidate: 604800 },
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok)
      return new Response(null, {
        status: response.status === 404 ? 404 : 502,
      });
    const type = response.headers.get("content-type") || "";
    if (!type.startsWith("image/")) return new Response(null, { status: 502 });
    const body = await response.arrayBuffer();
    if (body.byteLength > 4 * 1024 * 1024)
      return new Response(null, { status: 413 });
    return new Response(body, {
      headers: {
        "Content-Type": type,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}
