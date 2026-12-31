"use client";
import Link from "next/link";
import { collections } from "@/lib/commerce/categories";
import { useState, useRef } from "react";
import { usePathname } from "next/navigation";
import {
  Heart,
  Menu,
  Package,
  Search,
  ShoppingBag,
  Sparkles,
  User,
} from "lucide-react";
import { useHydrated } from "@/hooks/use-hydrated";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useCartActions, useTotalItems } from "@/lib/store/cart-store-provider";
import { useChatActions, useIsChatOpen } from "@/lib/store/chat-store-provider";
import { MotionLink, MotionButton } from "@/components/storefront/MotionLink";
import { BrandMark } from "@/components/storefront/BrandMark";
import {
  MotionToggle,
  useStorefrontMotion,
} from "@/components/storefront/MotionProvider";
import { ThemeToggle } from "@/components/storefront/ThemeToggle";
import { brandName } from "@/lib/storefront";
import type {
  ALL_CATEGORIES_QUERY_RESULT,
  SITE_SETTINGS_QUERY_RESULT,
} from "@/sanity.types";
gsap.registerPlugin(useGSAP);

function MenuLinks({
  close,
  categories,
}: {
  close: () => void;
  categories: ALL_CATEGORIES_QUERY_RESULT;
}) {
  const root = useRef<HTMLDivElement>(null);
  const { openChat } = useChatActions();
  const { enabled } = useStorefrontMotion();
  useGSAP(
    () => {
      if (!enabled) return;
      gsap.from(".sf-menu-links>a", {
        x: 24,
        autoAlpha: 0,
        duration: 0.5,
        stagger: 0.06,
        ease: "power3.out",
      });
    },
    { scope: root, dependencies: [enabled], revertOnUpdate: true },
  );
  return (
    <div ref={root}>
      <div className="sf-menu-links">
        <MotionLink href="/shop" onClick={close}>
          Shop all
        </MotionLink>
        <MotionLink href="/about" onClick={close}>
          Our story
        </MotionLink>
        <MotionLink href="/wishlist" onClick={close}>
          Saved pieces
        </MotionLink>
        <MotionLink href="/contact" onClick={close}>
          Get in touch
        </MotionLink>
      </div>
      <p className="mb-4 text-sm font-medium">Find your next piece</p>
      <div className="grid grid-cols-2 gap-4 text-sm">
        {collections(categories).map((c) => (
          <MotionLink
            key={c._id}
            href={`/shop?category=${c.slug}`}
            onClick={close}
          >
            {c.title ?? "Collection"}
          </MotionLink>
        ))}
      </div>
      <div className="mt-9 flex flex-wrap gap-5 text-sm">
        <MotionToggle />
        <Link
          href="/shop/orders"
          prefetch={false}
          onClick={close}
          className="sf-link"
        >
          My orders
        </Link>
        <Link href="/size-guide" onClick={close} className="sf-link">
          Size guide
        </Link>
        <MotionButton
          className="sf-link"
          onClick={() => {
            close();
            openChat();
          }}
        >
          Shopping assistant
        </MotionButton>
      </div>
    </div>
  );
}

export function Header({
  settings = null,
  categories = [],
}: {
  settings?: SITE_SETTINGS_QUERY_RESULT;
  categories?: ALL_CATEGORIES_QUERY_RESULT;
}) {
  const mounted = useHydrated();
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const { openCart } = useCartActions();
  const { openChat } = useChatActions();
  const isChatOpen = useIsChatOpen();
  const count = useTotalItems();
  const siteName = brandName(settings?.siteName);
  return (
    <>
      <a href="#main-content" className="sf-skip">
        Skip to content
      </a>
      <div className="sf-announcement">
        {settings?.announcement || "Culture fusion. Wear your culture."}
      </div>
      <header className="sf-header">
        <nav className="sf-width sf-nav" aria-label="Main navigation">
          <Link href="/" className="sf-logo" aria-label={`${siteName} home`}>
            <BrandMark />
          </Link>
          <div className="sf-nav-links">
            <MotionLink
              href="/shop"
              aria-current={pathname.startsWith("/shop") ? "page" : undefined}
            >
              The collection
            </MotionLink>
            <MotionLink
              href="/about"
              aria-current={pathname === "/about" ? "page" : undefined}
            >
              Our story
            </MotionLink>
            <MotionLink
              href="/faq"
              aria-current={pathname === "/faq" ? "page" : undefined}
            >
              Customer care
            </MotionLink>
          </div>
          <div className="sf-nav-actions">
            <Dialog>
              <DialogTrigger asChild>
                <button
                  type="button"
                  className="sf-icon-button sf-nav-hide-mobile"
                  aria-label="Search the collection"
                >
                  <Search />
                </button>
              </DialogTrigger>
              <DialogContent className="sf-modal">
                <DialogTitle>Find your next piece</DialogTitle>
                <DialogDescription>
                  Search the AdirEssence collection by name.
                </DialogDescription>
                <form
                  action="/shop"
                  method="get"
                  className="mt-3 flex flex-col gap-4"
                >
                  <label htmlFor="header-search" className="sr-only">
                    Search products
                  </label>
                  <input
                    id="header-search"
                    name="q"
                    type="search"
                    placeholder="Shirts, jorts, matching sets…"
                    className="min-h-12 rounded border border-border bg-transparent px-4 text-base"
                    required
                  />
                  <MotionButton type="submit" className="sf-button">
                    Search the collection
                  </MotionButton>
                </form>
              </DialogContent>
            </Dialog>
            <Link
              href="/wishlist"
              className="sf-icon-button sf-nav-hide-mobile"
              aria-label="Your saved pieces"
            >
              <Heart />
            </Link>
            <ThemeToggle />
            <MotionToggle compact />
            {!isChatOpen && (
              <button
                type="button"
                onClick={openChat}
                className="sf-icon-button sf-nav-hide-mobile"
                aria-label="Open shopping assistant"
              >
                <Sparkles />
              </button>
            )}
            <button
              type="button"
              className="sf-icon-button relative"
              onClick={openCart}
              aria-label={`Open bag (${count} ${count === 1 ? "item" : "items"})`}
            >
              <ShoppingBag />
              {count > 0 && (
                <span className="sf-cart-count" aria-hidden="true">
                  {count > 99 ? "99+" : count}
                </span>
              )}
            </button>
            <span className="sf-nav-hide-mobile inline-flex items-center">
              {mounted && (
                <>
                  <SignedIn>
                    <UserButton
                      afterSwitchSessionUrl="/"
                      appearance={{ elements: { avatarBox: "h-8 w-8" } }}
                    >
                      <UserButton.MenuItems>
                        <UserButton.Link
                          label="My orders"
                          labelIcon={<Package className="h-4 w-4" />}
                          href="/shop/orders"
                        />
                      </UserButton.MenuItems>
                    </UserButton>
                  </SignedIn>
                  <SignedOut>
                    <SignInButton mode="modal">
                      <button
                        type="button"
                        className="sf-icon-button"
                        aria-label="Sign in"
                      >
                        <User />
                      </button>
                    </SignInButton>
                  </SignedOut>
                </>
              )}
            </span>
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  className="sf-icon-button"
                  aria-label="Open navigation menu"
                >
                  <Menu />
                </button>
              </SheetTrigger>
              <SheetContent className="sf-menu data-[state=open]:animate-none data-[state=closed]:animate-none">
                <SheetTitle className="sf-logo-text">Make it yours.</SheetTitle>
                <SheetDescription className="sr-only">
                  Explore collections, your account and customer care.
                </SheetDescription>
                <MenuLinks
                  close={() => setMenuOpen(false)}
                  categories={categories}
                />
                <div className="mt-8 flex gap-3">
                  <SignedOut>
                    <SignInButton mode="modal">
                      <button
                        type="button"
                        className="sf-button sf-button--outline"
                        onClick={() => setMenuOpen(false)}
                      >
                        Sign in
                      </button>
                    </SignInButton>
                  </SignedOut>
                  <SignedIn>
                    <UserButton />
                  </SignedIn>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </nav>
      </header>
    </>
  );
}
