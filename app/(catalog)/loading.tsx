import FilmsCatalogPendingShell from "@/components/FilmsCatalogPendingShell";
import { getAuthUserSummary } from "@/lib/auth/session";

/**
 * Outer route fallback before auth resolves. Guest chrome + real
 * search/filters; Suspense then upgrades Saved/Watched once auth is known.
 * Distinct from FilmsPageClient so soft nav can remount the ready catalog.
 */
export default async function FilmsLoading() {
  const auth = await getAuthUserSummary();
  return <FilmsCatalogPendingShell auth={auth} showSubtitle />;
}
