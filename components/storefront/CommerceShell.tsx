"use client";
import { useEffect, type ReactNode } from "react";
import { CartStoreProvider } from "@/lib/store/cart-store-provider";
import { ChatStoreProvider } from "@/lib/store/chat-store-provider";
import { useWishlistStore } from "@/lib/store/wishlist-store";
import { Header } from "@/components/app/Header";
import { AppShell } from "@/components/app/AppShell";
import { CartSheet } from "@/components/app/CartSheet";
import { ChatSheet } from "@/components/app/ChatSheet";
import { Toaster } from "@/components/ui/sonner";
import { MotionProvider } from "@/components/storefront/MotionProvider";
import type {
  ALL_CATEGORIES_QUERYResult,
  SITE_SETTINGS_QUERYResult,
} from "@/sanity.types";
export function CommerceShell({
  children,
  footer,
  settings,
  categories,
}: {
  children: ReactNode;
  footer: ReactNode;
  settings: SITE_SETTINGS_QUERYResult;
  categories: ALL_CATEGORIES_QUERYResult;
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
