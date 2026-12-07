"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { buildCatalogPath } from "@/lib/catalog-url";
import {
  CATALOG_CONTROL_SIZE_PX,
  catalogCircleControlClass,
} from "@/lib/catalog-control-size";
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
  const iconSize = Math.round(CATALOG_CONTROL_SIZE_PX * (16 / 40));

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
      className={`inline-flex ${catalogCircleControlClass} shrink-0 items-center justify-center rounded-full border border-gray-300 bg-white p-0 text-gray-600 transition hover:bg-gray-50`}
    >
      <Search
        width={iconSize}
        height={iconSize}
        strokeWidth={2}
        aria-hidden="true"
        className="shrink-0"
      />
    </Link>
  );
}
