"use client";
import { ClerkFailed } from "@clerk/nextjs";
import { useEffect, type ReactNode } from "react";
import { CartStoreProvider } from "@/lib/store/cart-store-provider";
import { ChatStoreProvider } from "@/lib/store/chat-store-provider";
import { useWishlistStore } from "@/lib/store/wishlist-store";
import { Header } from "@/components/app/Header";
import { DeliveryNotice } from "@/components/app/DeliveryNotice";
import { AppShell } from "@/components/app/AppShell";
import { CartSheet } from "@/components/app/CartSheet";
import { ChatSheet } from "@/components/app/ChatSheet";
import { Toaster } from "@/components/ui/sonner";
import { MotionProvider } from "@/components/storefront/MotionProvider";
import type {
  ALL_CATEGORIES_QUERY_RESULT,
  SITE_SETTINGS_QUERY_RESULT,
} from "@/sanity.types";
export function CommerceShell({
  children,
  footer,
  settings,
  categories,
}: {
  children: ReactNode;
  footer: ReactNode;
  settings: SITE_SETTINGS_QUERY_RESULT;
  categories: ALL_CATEGORIES_QUERY_RESULT;
}) {
  useEffect(() => {
    Promise.resolve(useWishlistStore.persist.rehydrate()).finally(() =>
      useWishlistStore.setState({ hydrated: true }),
    );
  }, []);
  return (
    <MotionProvider>
      <CartStoreProvider>
        <ChatStoreProvider>
          <div className="storefront">
            <AppShell>
              <Header settings={settings} categories={categories} />
              <main id="main-content" tabIndex={-1}>
                <DeliveryNotice />
                <ClerkFailed>
                  <div
                    role="status"
                    className="sf-width flex flex-wrap items-center gap-x-4 gap-y-2 py-3 text-sm"
                  >
                    Sign-in is unavailable. You can still browse and save pieces
                    in your bag.
                    <button
                      type="button"
                      className="sf-link font-semibold"
                      onClick={() => window.location.reload()}
                    >
                      Retry sign-in
                    </button>
                  </div>
                </ClerkFailed>
                {children}
              </main>
              {footer}
            </AppShell>
            <CartSheet />
            <ChatSheet />
            <Toaster position="bottom-center" />
          </div>
        </ChatStoreProvider>
      </CartStoreProvider>
    </MotionProvider>
  );
}
