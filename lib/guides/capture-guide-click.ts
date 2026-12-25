import { captureAnalyticsEvent } from "@/lib/analytics";

type GuideClickProps = {
  guidePath: string;
  target: string;
  href?: string;
  label?: string;
  filmId?: string;
  filmTitle?: string;
  ctaPlacement?: "inline" | "banner";
};

/**
 * Named click events for guide chrome outside FilmEngageTracker cards.
 */
export function captureGuideClick({
  guidePath,
  target,
  href,
  label,
  filmId,
  filmTitle,
  ctaPlacement,
}: GuideClickProps): void {
  captureAnalyticsEvent("guide_nav_clicked", {
    guide_path: guidePath,
    source_path: guidePath,
    click_target: target,
    href: href ?? null,
    label: label ?? null,
    film_id: filmId ?? null,
    film_title: filmTitle ?? null,
    cta_placement: ctaPlacement ?? null,
  });
}
