"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { buildCatalogPath } from "@/lib/catalog-url";
import { markScrollHomeToTop } from "@/lib/scroll-home-to-top";

type CatalogLikeAnchorButtonProps = {
  filmTitle: string;
  /**
   * Catalog page: apply like-ranking in place (prefetch + client fetch).
   * Without this, the link does a full document navigation to `/?like=`.
   */
  onSelectLike?: (filmTitle: string) => void;
  onPrefetchLike?: (filmTitle: string) => void;
};

export default function CatalogLikeAnchorButton({
  filmTitle,
  onSelectLike,
  onPrefetchLike,
}: CatalogLikeAnchorButtonProps) {
  const title = filmTitle.trim();
  if (!title) {
    return null;
  }

  const href = buildCatalogPath({ like: title });
  const label = `More like this — ${title}`;

  return (
    <Link
      href={href}
      scroll
      data-testid="catalog-like-anchor-button"
      title={label}
      aria-label={label}
      onPointerEnter={() => onPrefetchLike?.(title)}
      onFocus={() => onPrefetchLike?.(title)}
      onClick={(event) => {
        markScrollHomeToTop();
        window.scrollTo(0, 0);
        if (!onSelectLike) {
          return;
        }
        // Keep href for open-in-new-tab / no-JS; same-tab uses the fast client path.
        if (
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          event.button !== 0
        ) {
          return;
        }
        event.preventDefault();
        onSelectLike(title);
      }}
      className="inline-flex w-max max-w-full cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium leading-none text-black transition hover:bg-stone-50"
    >
      <Search
        width={16}
        height={16}
        strokeWidth={2}
        aria-hidden="true"
        className="shrink-0"
      />
      More like this
    </Link>
  );
}
