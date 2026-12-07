"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { buildCatalogPath } from "@/lib/catalog-url";
import { markScrollHomeToTop } from "@/lib/scroll-home-to-top";

type CatalogLikeAnchorButtonProps = {
  filmTitle: string;
};

export default function CatalogLikeAnchorButton({
  filmTitle,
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
      onClick={() => {
        markScrollHomeToTop();
        window.scrollTo(0, 0);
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
