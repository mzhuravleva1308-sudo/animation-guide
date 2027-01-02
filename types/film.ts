export type Film = {

    id: string;
    title: string;
    original_title?: string | null;
    director?: string | null;
    year?: number | null; 
    country?: string | null;
    /** All official production countries (normalized English names). */
    production_countries?: string[] | null;
    /** Primary country when known; null when ambiguous or unknown. */
    primary_country?: string | null;
    duration_minutes?: number | null;
    festival?: string | null;
    section?: string | null;
    source_url?: string | null;
    watch_url?: string | null;
    image_url?: string | null;
    poster_url?: string | null;
    external_image_url?: string | null;
    /** Catalog card stills attached on the server. */
    catalog_stills?: { src: string; fullSrc: string }[] | null;
    scene_still_urls?: string[] | null;
    /** Storage-backed thumb/full pairs; originals stay in scene_still_urls. */
    scene_still_cached?:
      | { source: string; thumb: string; full: string }[]
      | null;
    trailer_url?: string | null;
    trailer_provider?: string | null;
    trailer_video_id?: string | null;
    trailer_source?: "manual" | "auto" | null;
    availability?: string | null;
    /**
     * TMDB/JustWatch where-to-watch summary for VPN UX:
     * curated providers with ISO region codes (no deep links).
     */
    watch_availability?: {
      source: "tmdb";
      checked_at: string;
      tmdb_id: number | null;
      offers: Array<{
        provider: string;
        type: "flatrate" | "rent" | "buy" | "free" | "ads";
        regions: string[];
      }>;
      apple_links?: {
        checked_at: string;
        track_id?: number | null;
        by_region: Record<string, string>;
      } | null;
      mubi_links?: {
        checked_at: string;
        url: string;
        slug: string;
      } | null;
      amazon_links?: {
        checked_at: string;
        url: string;
        asin: string | null;
        kind: "amazon" | "primevideo";
      } | null;
      prime_links?: {
        checked_at: string;
        url: string | null;
        id: string | null;
      } | null;
      youtube_links?: {
        checked_at: string;
        url: string | null;
        videoId: string | null;
      } | null;
    } | null;
    synopsis?: string | null;
    technique?: string | null;
    /** Live-action card header: "Object. Place" material fact. */
    material_fact?: string | null;
    moods?: string[] | null;
    aesthetic_tags: string[] | null;
    visual_world_tags?: string[] | null;
    storytelling_tags?: string[] | null;
    /**
     * Free-form plot hook (independent of storytelling_tags).
     * { headline, charge_lines, confidence? }
     */
    plot_charge?: {
      headline: string;
      charge_lines: string[];
      confidence?: "high" | "medium" | "low";
    } | null;
    narrative_tags: string[] | null;
    themes?: string[] | null;
    dialogue?: string | null;
    emotional_intensity?: number | null;
    weirdness?: number | null;
    kid_safety?: string | null;
    /** Recommended minimum child age for Family-friendly (3|5|7|9|12). */
    family_min_age?: 3 | 5 | 7 | 9 | 12 | null;
    why_i_might_like_it?: string | null;
    what_it_is?: string | null;
    the_mood?: string | null;
    personal_note?: string | null;
    status?: string | null;
    catalog_visible?: boolean;
    /** Catalog partition: animation (default) or live_action. */
    media_type?: "animation" | "live_action" | null;
    rating?: number | null;
    cold_start_score?: number | null;
    cold_start_note?: string | null;
    tmdb_id?: number | null;
    imdb_id?: string | null;
    normalized_title?: string | null;
    normalized_original_title?: string | null;
    festival_recognitions?: import("@/types/film-festival-recognition").FilmFestivalRecognition[] | null;
    festival_badges?: import("@/types/festival-badge").FestivalBadge[] | null;
    created_at?: string;
    quick_filters?: string[] | null;
  };