import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/studio",
        "/api/",
        "/webhook/",
        "/shop/checkout",
        "/shop/orders",
        "/shop/success",
        "/shop/declined",
        "/wishlist",
      ],
    },
    sitemap: siteUrl("/sitemap.xml"),
  };
}
