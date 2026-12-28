import { SCORE_MODE } from "./media-type.mjs";

/**
 * Prefer complete 3-axis animation scores. Until a profile is rebuilt,
 * fall back to legacy native rows so ranking does not shrink to a stale subset.
 *
 * @param {{ threeAxisCount?: number | null, nativeCount?: number | null }} input
 * @returns {"native" | "native_3axis"}
 */
export function pickAnimationCatalogScoreMode(input = {}) {
  const threeAxisCount = Number(input.threeAxisCount ?? 0);
  const nativeCount = Number(input.nativeCount ?? 0);

  if (threeAxisCount > 0 && threeAxisCount >= nativeCount) {
    return SCORE_MODE.native3Axis;
  }

  if (nativeCount > 0) {
    return SCORE_MODE.native;
  }

  return SCORE_MODE.native3Axis;
}
