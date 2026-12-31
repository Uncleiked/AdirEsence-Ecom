"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { RefreshCw } from "lucide-react";

export function CatalogueUnavailable({
  piece,
  checkout,
}: {
  piece?: boolean;
  checkout?: boolean;
}) {
  const router = useRouter();
  const [pending, refresh] = useTransition();
  return (
    <section
      className="sf-width sf-section grid items-center gap-10 md:grid-cols-2"
      aria-labelledby="catalogue-title"
    >
      <div>
        <h1 className="sf-display sf-section-heading" id="catalogue-title">
          {checkout
            ? "Checkout is on pause."
            : piece
              ? "We couldn’t load this piece."
              : "We couldn’t load the collection."}
        </h1>
        <p className="sf-body mt-5 max-w-md" role="status">
          {checkout
            ? "We couldn’t confirm delivery options. Your bag is saved. Please try again in a moment."
            : "The shop is having trouble connecting. Please try again in a moment. Your bag is saved."}
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-6">
          <button
            type="button"
            className="sf-button"
            disabled={pending}
            onClick={() => refresh(() => router.refresh())}
          >
            <RefreshCw
              aria-hidden="true"
              size={16}
              className={pending ? "animate-spin" : ""}
            />
            {pending ? "Reconnecting…" : "Try again"}
          </button>
          {piece || checkout ? (
            <Link className="sf-link" href="/shop">
              Back to shop
            </Link>
          ) : (
            <Link className="sf-link" href="/size-guide">
              Size guide
            </Link>
          )}
        </div>
      </div>
      <div className="relative mx-auto aspect-[4/5] w-full max-w-sm overflow-hidden rounded-xl">
        <Image
          src="/catalog/gowns/starfall-kaftan-gown.png"
          alt="Starfall Adire kaftan gown"
          fill
          sizes="(max-width: 440px) 90vw, 384px"
          className="object-cover"
        />
      </div>
    </section>
  );
}
