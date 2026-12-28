/**
 * Guests and unauthenticated clients may see the first catalog page only.
 * Signed-in viewers keep the full ranked list for filters and later pages.
 */

/**
 * @param {unknown} auth
 */
export function canBrowseFullPublicCatalog(auth) {
  return Boolean(auth);
}

/**
 * @template T
 * @param {T[] | null | undefined} films
 * @param {{ authenticated?: boolean, pageSize?: number }} [options]
 * @returns {{ films: T[], catalogTotalCount: number, catalogRestricted: boolean }}
 */
export function slicePublicCatalogFilmsForViewer(films, options = {}) {
  const list = Array.isArray(films) ? films : [];
  const catalogTotalCount = list.length;
  const pageSize = Number(options.pageSize);
  const limit =
    Number.isFinite(pageSize) && pageSize > 0 ? Math.floor(pageSize) : 24;

  if (options.authenticated) {
    return {
      films: list,
      catalogTotalCount,
      catalogRestricted: false,
    };
  }

  return {
    films: list.slice(0, limit),
    catalogTotalCount,
    catalogRestricted: catalogTotalCount > limit,
  };
}
