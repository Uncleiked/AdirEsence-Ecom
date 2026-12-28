import { Traffic } from "@/components/storefront/Traffic";
import type { ReactNode } from "react";
import { sanityFetch, SanityLive } from "@/sanity/lib/live";
import { SITE_SETTINGS_QUERY } from "@/lib/sanity/queries/landing";
import { ALL_CATEGORIES_QUERY } from "@/lib/sanity/queries/categories";
import { LandingFooter } from "@/components/layout/LandingFooter";
import { CommerceShell } from "@/components/storefront/CommerceShell";
import { LiveContentGate } from "@/components/storefront/LiveContentGate";
export async function StorefrontLayout({ children }: { children: ReactNode }) {
  const [settingsResult, categoriesResult] = await Promise.allSettled([
    sanityFetch({ query: SITE_SETTINGS_QUERY }),
    sanityFetch({ query: ALL_CATEGORIES_QUERY }),
  ]);
  const settings =
    settingsResult.status === "fulfilled" ? settingsResult.value.data : null;
  const categories =
    categoriesResult.status === "fulfilled" ? categoriesResult.value.data : [];
  return (
    <>
      <Traffic />
      <CommerceShell
        settings={settings}
        categories={categories}
        footer={<LandingFooter settings={settings} />}
      >
        {children}
      </CommerceShell>
      <LiveContentGate>
        <SanityLive refreshOnMount={false} refreshOnFocus={false} />
      </LiveContentGate>
    </>
  );
}
