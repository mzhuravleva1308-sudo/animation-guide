import FilmsCatalogPendingShell from "@/components/FilmsCatalogPendingShell";
import { getAuthUserSummary } from "@/lib/auth/session";

/** /films redirects to /; keep loading chrome consistent if this flashes. */
export default async function FilmsLoading() {
  const auth = await getAuthUserSummary();
  return <FilmsCatalogPendingShell auth={auth} showSubtitle />;
}
