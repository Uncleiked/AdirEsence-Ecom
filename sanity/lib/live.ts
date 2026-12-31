import "server-only";
import { cache } from "react";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { unstable_rethrow } from "next/navigation";
import { connection } from "next/server";
import type { ClientParams } from "next-sanity";
import { defineLive } from "next-sanity/live";
import { ALL_CATEGORIES_QUERY } from "@/lib/sanity/queries/categories";
import { client } from "./client";

// Live reads can make two trips for sync tags and content. Keep the timeout
// and retry policy local to browsing, never to payments or inventory writes.
const browseClient = client.withConfig({ timeout: 3000, maxRetries: 0 });
const live = defineLive({
  client: browseClient,
  strict: true,
  browserToken: false,
  serverToken: false,
});
export const SanityLive = live.SanityLive;

type PublicQuery<Q extends string> = { query: Q; params?: ClientParams<Q> };

let warnAfter = 0;
function warnOnce(error: unknown) {
  if (Date.now() < warnAfter) return;
  warnAfter = Date.now() + 30_000;
  const cause = error instanceof Error ? error.cause : undefined;
  const code =
    cause && typeof cause === "object" && "code" in cause
      ? cause.code
      : error instanceof Error
        ? error.name
        : "Unknown error";
  console.warn("Sanity catalogue read failed.", code);
}

export async function sanityFetch<const Q extends string>(
  options: PublicQuery<Q>,
) {
  const building = process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD;
  if (!building) {
    try {
      return await live.sanityFetch({
        ...options,
        stega: false,
        perspective: "published",
      });
    } catch (error) {
      unstable_rethrow(error);
      warnOnce(error);
    }
  }
  // One independent attempt against the published API when the CDN is down.
  const data = await (building ? client : browseClient).fetch(
    options.query,
    options.params ?? {},
    {
      stega: false,
      perspective: "published",
      useCdn: false,
      signal: AbortSignal.timeout(building ? 10000 : 3000),
      next: { revalidate: 60 },
    },
  );
  return { data };
}

// Distinguish a missing document or an empty collection from a lost connection.
// This is only for public content. Checkout always reads authoritative stock.
export async function optionalContent<const Q extends string>(
  options: PublicQuery<Q>,
) {
  try {
    const { data } = await sanityFetch(options);
    return { data, unavailable: false as const };
  } catch (error) {
    unstable_rethrow(error);
    warnOnce(error);
    // Do not permanently prerender an outage at build time.
    await connection();
    return { data: null, unavailable: true as const };
  }
}

// Navigation and shop filters share one result per render.
export const storefrontCategories = cache(
  async () =>
    (await optionalContent({ query: ALL_CATEGORIES_QUERY })).data ?? [],
);
