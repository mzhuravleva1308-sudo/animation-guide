import FilmsCatalogPendingShell from "@/components/FilmsCatalogPendingShell";

/**
 * Guest catalog chrome while the route streams. Auth upgrades on the client
 * so this fallback cannot opt the homepage into cookie-based rendering.
 */
export default function FilmsLoading() {
  return <FilmsCatalogPendingShell showSubtitle />;
}
