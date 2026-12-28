import "server-only";

import { unstable_cache } from "next/cache";

/** Shared tag for every public HTML/data cache that depends on the catalog. */
export const PUBLIC_CONTENT_CACHE_TAG = "public-content";

/** Safety TTL when an invalidation event is missed. */
export const PUBLIC_CONTENT_CACHE_TTL_SECONDS = 86400;

export function publicContentCacheOptions() {
  return {
    tags: [PUBLIC_CONTENT_CACHE_TAG],
    revalidate: PUBLIC_CONTENT_CACHE_TTL_SECONDS,
  };
}

/**
 * Tiny tagged entry so the root layout — and therefore every public Full Route
 * Cache page — depends on `public-content`.
 */
export const loadPublicContentCacheMarker = unstable_cache(
  async () => PUBLIC_CONTENT_CACHE_TAG,
  ["public-content-marker-v1"],
  publicContentCacheOptions()
);
