import { Traffic } from "@/components/storefront/Traffic";
import type { ReactNode } from "react";
import {
  optionalContent,
  SanityLive,
  storefrontCategories,
} from "@/sanity/lib/live";
import { SITE_SETTINGS_QUERY } from "@/lib/sanity/queries/landing";
import { LandingFooter } from "@/components/layout/LandingFooter";
import { CommerceShell } from "@/components/storefront/CommerceShell";
import { LiveContentGate } from "@/components/storefront/LiveContentGate";
export async function StorefrontLayout({ children }: { children: ReactNode }) {
  const [{ data: settings }, categories] = await Promise.all([
    optionalContent({ query: SITE_SETTINGS_QUERY }),
    storefrontCategories(),
  ]);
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
        <SanityLive includeDrafts={false} />
      </LiveContentGate>
    </>
  );
}
