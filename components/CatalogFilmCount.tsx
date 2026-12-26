type CatalogFilmCountProps = {
  count: number;
  updatedShortLabel?: string | null;
};

/** Shared “N films · Updated …” trailing count used by catalog and auto guides. */
export default function CatalogFilmCount({
  count,
  updatedShortLabel = null,
}: CatalogFilmCountProps) {
  if (count <= 0) {
    return null;
  }

  return (
    <p
      className="shrink-0 whitespace-nowrap text-right font-sans text-[13px] font-normal leading-none tracking-tight text-[#5c5d6e] antialiased [font-synthesis:none]"
      data-testid="catalog-film-count"
    >
      {count} {count === 1 ? "film" : "films"}
      {updatedShortLabel ? (
        <span data-testid="catalog-updated-short-label">
          {" "}
          · {updatedShortLabel}
        </span>
      ) : null}
    </p>
  );
}
