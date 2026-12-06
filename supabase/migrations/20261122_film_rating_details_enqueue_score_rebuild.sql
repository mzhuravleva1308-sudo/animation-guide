-- Enqueue personalized score rebuilds when per-axis rating detail changes.
-- Mirrors film_ratings triggers so detailing Visual/Mood/Plot refreshes recommendations.

DROP TRIGGER IF EXISTS film_rating_details_enqueue_profile_score_rebuild_insert_delete
  ON public.film_rating_details;
DROP TRIGGER IF EXISTS film_rating_details_enqueue_profile_score_rebuild_update
  ON public.film_rating_details;

CREATE TRIGGER film_rating_details_enqueue_profile_score_rebuild_insert_delete
  AFTER INSERT OR DELETE ON public.film_rating_details
  FOR EACH ROW
  EXECUTE FUNCTION public.enqueue_profile_score_rebuild();

CREATE TRIGGER film_rating_details_enqueue_profile_score_rebuild_update
  AFTER UPDATE OF visual_rating, mood_rating, plot_rating
  ON public.film_rating_details
  FOR EACH ROW
  WHEN (
    OLD.visual_rating IS DISTINCT FROM NEW.visual_rating
    OR OLD.mood_rating IS DISTINCT FROM NEW.mood_rating
    OR OLD.plot_rating IS DISTINCT FROM NEW.plot_rating
  )
  EXECUTE FUNCTION public.enqueue_profile_score_rebuild();
