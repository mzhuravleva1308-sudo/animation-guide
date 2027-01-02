import { TWO_D_ANIMATED_MOVIES_GUIDE } from "./2d-animated-movies.mjs";
import { ADAM_ELLIOT_MOVIES_GUIDE } from "./adam-elliot-movies.mjs";
import { ADULT_ANIMATED_MOVIES_GUIDE } from "./adult-animated-movies.mjs";
import { ANIMATED_MOVIES_FOR_AGES_3_6_GUIDE } from "./animated-movies-for-ages-3-6.mjs";
import { ANIMATED_MOVIES_FOR_AGES_7_8_GUIDE } from "./animated-movies-for-ages-7-8.mjs";
import { ANIMATED_MOVIES_FOR_AGES_9_11_GUIDE } from "./animated-movies-for-ages-9-11.mjs";
import { ANIMATION_FILMMAKERS_GUIDE } from "./animation-filmmakers.mjs";
import { ANIMATION_STYLES_GUIDE } from "./animation-styles.mjs";
import { BEAUTIFUL_ANIMATED_FILMS_GUIDE } from "./beautiful-animated-films.mjs";
import { BEST_ANIMATED_FEATURE_WINNERS_GUIDE } from "./best-animated-feature-winners.mjs";
import { BEST_ANIMATED_MOVIES_2025_GUIDE } from "./best-animated-movies-2025.mjs";
import { BEST_ANIMATED_MOVIES_2026_GUIDE } from "./best-animated-movies-2026.mjs";
import { BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE } from "./best-animated-movies-for-adults.mjs";
import { BEST_FAMILY_ANIMATED_MOVIES_GUIDE } from "./best-family-animated-movies.mjs";
import { BEST_STOP_MOTION_MOVIES_GUIDE } from "./best-stop-motion-movies.mjs";
import { CHRISTMAS_NEW_YEAR_ANIMATED_FILMS_GUIDE } from "./christmas-new-year-animated-films.mjs";
import { CLAY_ANIMATION_MOVIES_GUIDE } from "./clay-animation-movies.mjs";
import { CLAUDE_BARRAS_MOVIES_GUIDE } from "./claude-barras-movies.mjs";
import { FILMS_LIKE_A_SILENT_VOICE_GUIDE } from "./films-like-a-silent-voice.mjs";
import { FILMS_LIKE_CORALINE_GUIDE } from "./films-like-coraline.mjs";
import { FILMS_LIKE_FANTASTIC_MR_FOX_GUIDE } from "./films-like-fantastic-mr-fox.mjs";
import { FILMS_LIKE_FLOW_GUIDE } from "./films-like-flow.mjs";
import { FILMS_LIKE_SPIRITED_AWAY_GUIDE } from "./films-like-spirited-away.mjs";
import { FRENCH_ANIMATED_FILMS_GUIDE } from "./french-animated-films.mjs";
import { FUNNY_ANIMATED_MOVIES_GUIDE } from "./funny-animated-movies.mjs";
import { GINTS_ZILBALODIS_MOVIES_GUIDE } from "./gints-zilbalodis-movies.mjs";
import { HAND_DRAWN_ANIMATED_FILMS_GUIDE } from "./hand-drawn-animated-films.mjs";
import { HOW_TO_FIND_ANIMATION_YOULL_LOVE_GUIDE } from "./how-to-find-animation-youll-love.mjs";
import { INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE } from "./indie-animated-movies-beyond-studios.mjs";
import { KOREAN_ANIMATED_MOVIES_GUIDE } from "./korean-animated-movies.mjs";
import { MICHAEL_DUDOK_DE_WIT_MOVIES_GUIDE } from "./michael-dudok-de-wit-movies.mjs";
import { NICK_PARK_MOVIES_GUIDE } from "./nick-park-movies.mjs";
import { ROTOSCOPE_ANIMATION_MOVIES_GUIDE } from "./rotoscope-animation-movies.mjs";
import { SAD_ANIMATED_MOVIES_GUIDE } from "./sad-animated-movies.mjs";
import { SPANISH_ANIMATED_MOVIES_GUIDE } from "./spanish-animated-movies.mjs";
import { STOP_MOTION_ANIMATED_MOVIES_GUIDE } from "./stop-motion-animated-movies.mjs";
import { STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE } from "./strange-festival-animated-movies.mjs";
import { SYLVAIN_CHOMET_MOVIES_GUIDE } from "./sylvain-chomet-movies.mjs";
import { TOMM_MOORE_MOVIES_GUIDE } from "./tomm-moore-movies.mjs";

export const GUIDES_INDEX_PATH = "/guides";

/**
 * @typedef {{
 *   slug: string,
 *   href: string,
 *   label: string,
 *   title: string,
 *   description: string,
 *   coverTitle: string,
 *   coverPosterPath?: string,
 *   coverAspect?: "portrait" | "landscape",
 *   seoImage?: string,
 *   pinned?: boolean,
 *   wip?: boolean,
 *   publishedAt: string,
 *   updatedAt: string,
 * }} PublicGuideLink
 */

/**
 * Public editorial guides listed on /guides.
 * Pinned meta-guides first, then `publishedAt` descending (newest first).
 * `coverTitle` labels the guides-index card cover. Prefer a catalog feature
 * poster via `loadGuideCoverFilms`. For guide shorts (never catalog), set
 * `coverPosterPath` to a static file under `public/` (see guides-shorts-not-catalog).
 * Author / director guides use a static collage cover: filmmaker photo plus
 * two stills from one signature animation.
 *
 * Optional `seoImage` is a site-relative path under `public/` used only for
 * `og:image` / `twitter:image` / JSON-LD `primaryImageOfPage` + `image`
 * (independent of the index card and of the first listed film).
 * Without `seoImage`, `resolveGuidePrimaryImage` falls back to cover / list logic.
 * `publishedAt` / `updatedAt` are YYYY-MM-DD editorial dates.
 *
 * WIP drafts stay in lib/guides but are not listed here until ready to publish.
 */
/** @type {PublicGuideLink[]} */
const PUBLIC_GUIDE_LINK_DEFS = [
  {
    slug: HOW_TO_FIND_ANIMATION_YOULL_LOVE_GUIDE.slug,
    href: `/guides/${HOW_TO_FIND_ANIMATION_YOULL_LOVE_GUIDE.slug}`,
    label: "How to discover animation you'll love",
    title: HOW_TO_FIND_ANIMATION_YOULL_LOVE_GUIDE.h1,
    description: HOW_TO_FIND_ANIMATION_YOULL_LOVE_GUIDE.intro[0],
    coverTitle: "How to discover animation you'll love",
    coverPosterPath: "/guides/how-to-find-animation-youll-love/cover.jpg",
    seoImage: "/guides/how-to-find-animation-youll-love/cover.jpg",
    pinned: true,
    publishedAt: "2026-12-02",
    updatedAt: "2026-12-28",
  },
  {
    slug: BEST_ANIMATED_MOVIES_2025_GUIDE.slug,
    href: `/guides/${BEST_ANIMATED_MOVIES_2025_GUIDE.slug}`,
    label: "Best animated movies 2025",
    title: BEST_ANIMATED_MOVIES_2025_GUIDE.h1,
    description:
      BEST_ANIMATED_MOVIES_2025_GUIDE.metaDescription ??
      BEST_ANIMATED_MOVIES_2025_GUIDE.intro[0],
    coverTitle: "Best animated movies 2025",
    coverPosterPath: "/guides/best-animated-movies-2025/cover.jpg",
    seoImage: "/guides/best-animated-movies-2025/seo.jpg",
    publishedAt: "2027-01-02",
    updatedAt: "2027-01-02",
  },
  {
    slug: BEST_ANIMATED_MOVIES_2026_GUIDE.slug,
    href: `/guides/${BEST_ANIMATED_MOVIES_2026_GUIDE.slug}`,
    label: "Best animated movies 2026",
    title: BEST_ANIMATED_MOVIES_2026_GUIDE.h1,
    description:
      BEST_ANIMATED_MOVIES_2026_GUIDE.metaDescription ??
      BEST_ANIMATED_MOVIES_2026_GUIDE.intro[0],
    coverTitle: "Best animated movies 2026",
    coverPosterPath: "/guides/best-animated-movies-2026/cover.jpg",
    seoImage: "/guides/best-animated-movies-2026/seo.jpg",
    publishedAt: "2027-01-02",
    updatedAt: "2027-01-02",
  },
  {
    slug: STOP_MOTION_ANIMATED_MOVIES_GUIDE.slug,
    href: `/guides/${STOP_MOTION_ANIMATED_MOVIES_GUIDE.slug}`,
    label: "Stop motion animated movies",
    title: STOP_MOTION_ANIMATED_MOVIES_GUIDE.h1,
    description:
      STOP_MOTION_ANIMATED_MOVIES_GUIDE.metaDescription ??
      STOP_MOTION_ANIMATED_MOVIES_GUIDE.intro[0],
    coverTitle: "Stop motion animation",
    coverPosterPath: "/guides/stop-motion-animated-movies/cover.jpg",
    seoImage: "/guides/stop-motion-animated-movies/seo.jpg",
    publishedAt: "2027-01-01",
    updatedAt: "2027-01-02",
  },
  {
    slug: ROTOSCOPE_ANIMATION_MOVIES_GUIDE.slug,
    href: `/guides/${ROTOSCOPE_ANIMATION_MOVIES_GUIDE.slug}`,
    label: "Rotoscope animated movies",
    title: ROTOSCOPE_ANIMATION_MOVIES_GUIDE.h1,
    description:
      ROTOSCOPE_ANIMATION_MOVIES_GUIDE.metaDescription ??
      ROTOSCOPE_ANIMATION_MOVIES_GUIDE.intro[0],
    coverTitle: "Rotoscope animation",
    coverPosterPath: "/guides/rotoscope-animation-movies/cover.jpg",
    seoImage: "/guides/rotoscope-animation-movies/seo.jpg",
    publishedAt: "2027-01-01",
    updatedAt: "2027-01-02",
  },
  {
    slug: HAND_DRAWN_ANIMATED_FILMS_GUIDE.slug,
    href: `/guides/${HAND_DRAWN_ANIMATED_FILMS_GUIDE.slug}`,
    label: "Hand-drawn animated films",
    title: HAND_DRAWN_ANIMATED_FILMS_GUIDE.h1,
    description:
      HAND_DRAWN_ANIMATED_FILMS_GUIDE.metaDescription ??
      HAND_DRAWN_ANIMATED_FILMS_GUIDE.intro[0],
    coverTitle: "Hand-drawn animation",
    coverPosterPath: "/guides/hand-drawn-animated-films/cover.jpg",
    seoImage: "/guides/hand-drawn-animated-films/seo.jpg",
    publishedAt: "2027-01-01",
    updatedAt: "2027-01-02",
  },
  {
    slug: BEST_ANIMATED_FEATURE_WINNERS_GUIDE.slug,
    href: `/guides/${BEST_ANIMATED_FEATURE_WINNERS_GUIDE.slug}`,
    label: "Best animated feature winners",
    title: BEST_ANIMATED_FEATURE_WINNERS_GUIDE.h1,
    description:
      BEST_ANIMATED_FEATURE_WINNERS_GUIDE.metaDescription ??
      BEST_ANIMATED_FEATURE_WINNERS_GUIDE.intro[0],
    coverTitle: "Festival grand prizes",
    coverPosterPath: "/guides/best-animated-feature-winners/cover.jpg",
    seoImage: "/guides/best-animated-feature-winners/seo.jpg",
    publishedAt: "2027-01-02",
    updatedAt: "2027-01-02",
  },
  {
    slug: KOREAN_ANIMATED_MOVIES_GUIDE.slug,
    href: `/guides/${KOREAN_ANIMATED_MOVIES_GUIDE.slug}`,
    label: "Korean animated movies",
    title: KOREAN_ANIMATED_MOVIES_GUIDE.h1,
    description:
      KOREAN_ANIMATED_MOVIES_GUIDE.metaDescription ??
      KOREAN_ANIMATED_MOVIES_GUIDE.intro[0],
    coverTitle: "Korea",
    // Country graphic — not a catalog film poster.
    coverPosterPath: "/guides/korean-animated-movies/cover.jpg",
    // Dedicated SERP/share still (Google primaryImageOfPage / og:image).
    seoImage: "/guides/korean-animated-movies/seo.jpg",
    publishedAt: "2027-01-01",
    updatedAt: "2027-01-01",
  },
  {
    slug: ADULT_ANIMATED_MOVIES_GUIDE.slug,
    href: `/guides/${ADULT_ANIMATED_MOVIES_GUIDE.slug}`,
    label: "Adult animated movies",
    title: ADULT_ANIMATED_MOVIES_GUIDE.h1,
    description:
      ADULT_ANIMATED_MOVIES_GUIDE.metaDescription ??
      ADULT_ANIMATED_MOVIES_GUIDE.intro[0],
    coverTitle: "Adult animated movies",
    // Guide artwork — not a catalog film poster.
    coverPosterPath: "/guides/adult-animated-movies/cover.jpg",
    seoImage: "/guides/adult-animated-movies/cover.jpg",
    publishedAt: "2027-01-01",
    updatedAt: "2027-01-01",
  },
  {
    slug: NICK_PARK_MOVIES_GUIDE.slug,
    href: `/guides/${NICK_PARK_MOVIES_GUIDE.slug}`,
    label: "Nick Park movies",
    title: NICK_PARK_MOVIES_GUIDE.h1,
    description: NICK_PARK_MOVIES_GUIDE.intro[0],
    coverTitle: "Wallace & Gromit: The Curse of the Were-Rabbit",
    coverPosterPath: "/guides/nick-park-movies/cover.jpg",
    coverAspect: "landscape",
    seoImage: "/guides/nick-park-movies/cover.jpg",
    publishedAt: "2026-12-30",
    updatedAt: "2026-12-30",
  },
  {
    slug: ANIMATED_MOVIES_FOR_AGES_3_6_GUIDE.slug,
    href: `/guides/${ANIMATED_MOVIES_FOR_AGES_3_6_GUIDE.slug}`,
    label: "Animated movies for ages 3–6",
    title: ANIMATED_MOVIES_FOR_AGES_3_6_GUIDE.h1,
    description:
      ANIMATED_MOVIES_FOR_AGES_3_6_GUIDE.metaDescription ??
      ANIMATED_MOVIES_FOR_AGES_3_6_GUIDE.intro[0],
    coverTitle: "Ernest & Celestine",
    coverPosterPath: "/guides/animated-movies-for-ages-3-6/cover.jpg",
    publishedAt: "2026-12-30",
    updatedAt: "2026-12-30",
  },
  {
    slug: ANIMATED_MOVIES_FOR_AGES_9_11_GUIDE.slug,
    href: `/guides/${ANIMATED_MOVIES_FOR_AGES_9_11_GUIDE.slug}`,
    label: "Animated movies for kids ages 9–11",
    title: ANIMATED_MOVIES_FOR_AGES_9_11_GUIDE.h1,
    description:
      ANIMATED_MOVIES_FOR_AGES_9_11_GUIDE.metaDescription ??
      ANIMATED_MOVIES_FOR_AGES_9_11_GUIDE.intro[0],
    coverTitle: "Mirai",
    coverPosterPath: "/guides/animated-movies-for-ages-9-11/cover.jpg",
    publishedAt: "2026-12-31",
    updatedAt: "2026-12-31",
  },
  {
    slug: ANIMATED_MOVIES_FOR_AGES_7_8_GUIDE.slug,
    href: `/guides/${ANIMATED_MOVIES_FOR_AGES_7_8_GUIDE.slug}`,
    label: "Animated movies for kids ages 7–8",
    title: ANIMATED_MOVIES_FOR_AGES_7_8_GUIDE.h1,
    description:
      ANIMATED_MOVIES_FOR_AGES_7_8_GUIDE.metaDescription ??
      ANIMATED_MOVIES_FOR_AGES_7_8_GUIDE.intro[0],
    coverTitle: "Song of the Sea",
    coverPosterPath: "/guides/animated-movies-for-ages-7-8/cover.jpg",
    publishedAt: "2026-12-31",
    updatedAt: "2026-12-31",
  },
  {
    slug: FUNNY_ANIMATED_MOVIES_GUIDE.slug,
    href: `/guides/${FUNNY_ANIMATED_MOVIES_GUIDE.slug}`,
    label: "Funny Animated Movies: Dark, Witty and Absurd",
    title: FUNNY_ANIMATED_MOVIES_GUIDE.h1,
    description: FUNNY_ANIMATED_MOVIES_GUIDE.intro[0],
    coverTitle: "The Rabbi's Cat",
    publishedAt: "2026-12-03",
    updatedAt: "2026-12-03",
  },
  {
    slug: CLAY_ANIMATION_MOVIES_GUIDE.slug,
    href: `/guides/${CLAY_ANIMATION_MOVIES_GUIDE.slug}`,
    label: "Clay Animation Movies",
    title: CLAY_ANIMATION_MOVIES_GUIDE.h1,
    description: CLAY_ANIMATION_MOVIES_GUIDE.intro[0],
    coverTitle: "Creature Comforts",
    // Short — not a catalog film; static guide poster only.
    coverPosterPath: "/guides/clay-animation-movies/creature-comforts-cover.jpg",
    publishedAt: "2026-11-22",
    updatedAt: "2026-12-07",
  },
  {
    slug: SAD_ANIMATED_MOVIES_GUIDE.slug,
    href: `/guides/${SAD_ANIMATED_MOVIES_GUIDE.slug}`,
    label: "Sad animated movies",
    title: SAD_ANIMATED_MOVIES_GUIDE.h1,
    description: SAD_ANIMATED_MOVIES_GUIDE.intro[0],
    coverTitle: "I Lost My Body",
    publishedAt: "2026-11-22",
    updatedAt: "2026-11-29",
  },
  {
    slug: BEST_STOP_MOTION_MOVIES_GUIDE.slug,
    href: `/guides/${BEST_STOP_MOTION_MOVIES_GUIDE.slug}`,
    label: "Best stop motion movies",
    title: BEST_STOP_MOTION_MOVIES_GUIDE.h1,
    description: BEST_STOP_MOTION_MOVIES_GUIDE.intro[0],
    coverTitle: "No Dogs or Italians Allowed",
    publishedAt: "2026-11-21",
    updatedAt: "2026-11-24",
  },
  {
    slug: BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE.slug,
    href: `/guides/${BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE.slug}`,
    label: "Best animated movies for adults",
    title: BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE.h1,
    description: BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE.intro[0],
    coverTitle: "Mars Express",
    // Square SERP/share still — Mars Express (same subject as index cover).
    seoImage: "/guides/best-animated-movies-for-adults/seo.jpg",
    publishedAt: "2026-11-20",
    updatedAt: "2026-12-07",
  },
  {
    slug: TOMM_MOORE_MOVIES_GUIDE.slug,
    href: `/guides/${TOMM_MOORE_MOVIES_GUIDE.slug}`,
    label: "Tomm Moore movies",
    title: TOMM_MOORE_MOVIES_GUIDE.h1,
    description: TOMM_MOORE_MOVIES_GUIDE.intro[0],
    coverTitle: "Wolfwalkers",
    coverPosterPath: "/guides/tomm-moore-movies/cover.jpg",
    coverAspect: "landscape",
    seoImage: "/guides/tomm-moore-movies/cover.jpg",
    publishedAt: "2026-11-18",
    updatedAt: "2026-11-20",
  },
  {
    slug: CHRISTMAS_NEW_YEAR_ANIMATED_FILMS_GUIDE.slug,
    href: `/guides/${CHRISTMAS_NEW_YEAR_ANIMATED_FILMS_GUIDE.slug}`,
    label: "Winter Magic: Animated Films for Grown-Ups",
    title: CHRISTMAS_NEW_YEAR_ANIMATED_FILMS_GUIDE.h1,
    description: CHRISTMAS_NEW_YEAR_ANIMATED_FILMS_GUIDE.intro[0],
    coverTitle: "Tony, Shelly and the Magic Light",
    publishedAt: "2026-11-17",
    updatedAt: "2026-11-17",
  },
  {
    slug: FILMS_LIKE_SPIRITED_AWAY_GUIDE.slug,
    href: `/guides/${FILMS_LIKE_SPIRITED_AWAY_GUIDE.slug}`,
    label: "9 Movies Like Spirited Away",
    title: FILMS_LIKE_SPIRITED_AWAY_GUIDE.h1,
    description: FILMS_LIKE_SPIRITED_AWAY_GUIDE.intro[0],
    coverTitle: "Spirited Away",
    // Square SERP/share still — not the index card, not first list poster.
    seoImage: "/guides/films-like-spirited-away/seo.jpg",
    publishedAt: "2026-11-15",
    updatedAt: "2026-11-15",
  },
  {
    slug: FILMS_LIKE_FLOW_GUIDE.slug,
    href: `/guides/${FILMS_LIKE_FLOW_GUIDE.slug}`,
    label: "9 Movies Like Flow",
    title: FILMS_LIKE_FLOW_GUIDE.h1,
    description: FILMS_LIKE_FLOW_GUIDE.intro[0],
    coverTitle: "Flow",
    // Square SERP/share still — not the index card, not first list poster.
    seoImage: "/guides/films-like-flow/seo.jpg",
    publishedAt: "2026-08-17",
    updatedAt: "2026-12-07",
  },
  {
    // Same calendar day as Beautiful; listed first so stable sort keeps it newer.
    slug: STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE.slug,
    href: `/guides/${STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE.slug}`,
    label: "Strange festival animated movies",
    title: STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE.h1,
    description: STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE.intro[0],
    coverTitle: "Nobody",
    publishedAt: "2026-08-18",
    updatedAt: "2026-11-05",
  },
  {
    slug: BEAUTIFUL_ANIMATED_FILMS_GUIDE.slug,
    href: `/guides/${BEAUTIFUL_ANIMATED_FILMS_GUIDE.slug}`,
    label: "Beautiful animated films",
    title: BEAUTIFUL_ANIMATED_FILMS_GUIDE.h1,
    description: BEAUTIFUL_ANIMATED_FILMS_GUIDE.intro[0],
    coverTitle: "Arco",
    publishedAt: "2026-08-18",
    updatedAt: "2026-12-07",
  },
  {
    slug: ANIMATION_STYLES_GUIDE.slug,
    href: `/guides/${ANIMATION_STYLES_GUIDE.slug}`,
    label: "Animation styles",
    title: ANIMATION_STYLES_GUIDE.h1,
    description: ANIMATION_STYLES_GUIDE.intro[0],
    coverTitle: "Fantastic Planet",
    publishedAt: "2026-08-20",
    updatedAt: "2026-11-29",
  },
  {
    slug: INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE.slug,
    href: `/guides/${INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE.slug}`,
    label: "Indie animated movies beyond the studios",
    title: INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE.h1,
    description: INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE.intro[0],
    coverTitle: "The Painting",
    publishedAt: "2026-08-21",
    updatedAt: "2026-12-03",
  },
  {
    slug: FILMS_LIKE_CORALINE_GUIDE.slug,
    href: `/guides/${FILMS_LIKE_CORALINE_GUIDE.slug}`,
    label: "9 Movies Like Coraline",
    title: FILMS_LIKE_CORALINE_GUIDE.h1,
    description: FILMS_LIKE_CORALINE_GUIDE.intro[0],
    coverTitle: "Coraline",
    // Square SERP/share still — not the index card, not first list poster.
    seoImage: "/guides/films-like-coraline/seo.jpg",
    publishedAt: "2026-11-05",
    updatedAt: "2026-11-11",
  },
  {
    slug: ADAM_ELLIOT_MOVIES_GUIDE.slug,
    href: `/guides/${ADAM_ELLIOT_MOVIES_GUIDE.slug}`,
    label: "Adam Elliot movies",
    title: ADAM_ELLIOT_MOVIES_GUIDE.h1,
    description: ADAM_ELLIOT_MOVIES_GUIDE.intro[0],
    coverTitle: "Mary and Max",
    coverPosterPath: "/guides/adam-elliot-movies/cover.jpg",
    coverAspect: "landscape",
    seoImage: "/guides/adam-elliot-movies/cover.jpg",
    publishedAt: "2026-11-07",
    updatedAt: "2026-11-07",
  },
  {
    slug: SYLVAIN_CHOMET_MOVIES_GUIDE.slug,
    href: `/guides/${SYLVAIN_CHOMET_MOVIES_GUIDE.slug}`,
    label: "Sylvain Chomet movies",
    title: SYLVAIN_CHOMET_MOVIES_GUIDE.h1,
    description: SYLVAIN_CHOMET_MOVIES_GUIDE.intro[0],
    coverTitle: "The Triplets of Belleville",
    coverPosterPath: "/guides/sylvain-chomet-movies/cover.jpg",
    coverAspect: "landscape",
    seoImage: "/guides/sylvain-chomet-movies/cover.jpg",
    publishedAt: "2026-12-01",
    updatedAt: "2026-12-01",
  },
  {
    slug: FRENCH_ANIMATED_FILMS_GUIDE.slug,
    href: `/guides/${FRENCH_ANIMATED_FILMS_GUIDE.slug}`,
    label: "French animated films",
    title: FRENCH_ANIMATED_FILMS_GUIDE.h1,
    description:
      FRENCH_ANIMATED_FILMS_GUIDE.metaDescription ??
      FRENCH_ANIMATED_FILMS_GUIDE.intro[0],
    coverTitle: "France",
    // Country graphic — not a catalog film poster.
    coverPosterPath: "/guides/french-animated-films/cover.jpg",
    // Dedicated SERP/share still (Google primaryImageOfPage / og:image).
    seoImage: "/guides/french-animated-films/seo.jpg",
    publishedAt: "2026-12-07",
    updatedAt: "2026-12-07",
  },
  {
    slug: SPANISH_ANIMATED_MOVIES_GUIDE.slug,
    href: `/guides/${SPANISH_ANIMATED_MOVIES_GUIDE.slug}`,
    label: "Spanish animated movies",
    title: SPANISH_ANIMATED_MOVIES_GUIDE.h1,
    description:
      SPANISH_ANIMATED_MOVIES_GUIDE.metaDescription ??
      SPANISH_ANIMATED_MOVIES_GUIDE.intro[0],
    coverTitle: "Spain",
    // Country graphic — not a catalog film poster.
    coverPosterPath: "/guides/spanish-animated-movies/cover.jpg",
    // Dedicated SERP/share still (Google primaryImageOfPage / og:image).
    seoImage: "/guides/spanish-animated-movies/seo.jpg",
    publishedAt: "2026-12-07",
    updatedAt: "2026-12-07",
  },
  {
    slug: CLAUDE_BARRAS_MOVIES_GUIDE.slug,
    href: `/guides/${CLAUDE_BARRAS_MOVIES_GUIDE.slug}`,
    label: "Claude Barras movies",
    title: CLAUDE_BARRAS_MOVIES_GUIDE.h1,
    description: CLAUDE_BARRAS_MOVIES_GUIDE.intro[0],
    coverTitle: "My Life as a Courgette",
    coverPosterPath: "/guides/claude-barras-movies/cover.jpg",
    coverAspect: "landscape",
    seoImage: "/guides/claude-barras-movies/cover.jpg",
    publishedAt: "2026-12-23",
    updatedAt: "2026-12-23",
  },
  {
    slug: MICHAEL_DUDOK_DE_WIT_MOVIES_GUIDE.slug,
    href: `/guides/${MICHAEL_DUDOK_DE_WIT_MOVIES_GUIDE.slug}`,
    label: "Michaël Dudok de Wit movies",
    title: MICHAEL_DUDOK_DE_WIT_MOVIES_GUIDE.h1,
    description: MICHAEL_DUDOK_DE_WIT_MOVIES_GUIDE.intro[0],
    coverTitle: "The Red Turtle",
    coverPosterPath: "/guides/michael-dudok-de-wit-movies/cover.jpg",
    coverAspect: "landscape",
    seoImage: "/guides/michael-dudok-de-wit-movies/cover.jpg",
    publishedAt: "2026-12-26",
    updatedAt: "2026-12-26",
  },
  {
    slug: GINTS_ZILBALODIS_MOVIES_GUIDE.slug,
    href: `/guides/${GINTS_ZILBALODIS_MOVIES_GUIDE.slug}`,
    label: "Gints Zilbalodis movies",
    title: GINTS_ZILBALODIS_MOVIES_GUIDE.h1,
    description: GINTS_ZILBALODIS_MOVIES_GUIDE.intro[0],
    coverTitle: "Flow",
    coverPosterPath: "/guides/gints-zilbalodis-movies/cover.jpg",
    coverAspect: "landscape",
    seoImage: "/guides/gints-zilbalodis-movies/cover.jpg",
    publishedAt: "2026-12-28",
    updatedAt: "2026-12-28",
  },
  {
    slug: ANIMATION_FILMMAKERS_GUIDE.slug,
    href: `/guides/${ANIMATION_FILMMAKERS_GUIDE.slug}`,
    label: "Animation filmmakers",
    title: ANIMATION_FILMMAKERS_GUIDE.h1,
    description: ANIMATION_FILMMAKERS_GUIDE.intro[0],
    coverTitle: "Animation filmmakers",
    coverPosterPath: "/guides/animation-filmmakers/cover.jpg",
    coverAspect: "landscape",
    seoImage: "/guides/animation-filmmakers/cover.jpg",
    publishedAt: "2026-12-28",
    updatedAt: "2026-12-28",
  },
];

/** @type {PublicGuideLink[]} */
export const PUBLIC_GUIDE_LINKS = [...PUBLIC_GUIDE_LINK_DEFS].sort((a, b) => {
  const pinnedDelta = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
  if (pinnedDelta !== 0) {
    return pinnedDelta;
  }
  return a.publishedAt < b.publishedAt ? 1 : a.publishedAt > b.publishedAt ? -1 : 0;
});

/**
 * Draft guides with a local route page but not yet in PUBLIC_GUIDE_LINKS.
 * Shown on /guides only in development (see getGuidesIndexLinks).
 *
 * @type {PublicGuideLink[]}
 */
export const WIP_GUIDE_LINKS = [
  {
    slug: BEST_FAMILY_ANIMATED_MOVIES_GUIDE.slug,
    href: `/guides/${BEST_FAMILY_ANIMATED_MOVIES_GUIDE.slug}`,
    label: "Best family animated movies",
    title: BEST_FAMILY_ANIMATED_MOVIES_GUIDE.h1,
    description: BEST_FAMILY_ANIMATED_MOVIES_GUIDE.intro[0],
    coverTitle: "Ernest & Celestine",
    wip: true,
    publishedAt: "2026-12-04",
    updatedAt: "2026-12-07",
  },
  {
    slug: TWO_D_ANIMATED_MOVIES_GUIDE.slug,
    href: `/guides/${TWO_D_ANIMATED_MOVIES_GUIDE.slug}`,
    label: "2D animated movies",
    title: TWO_D_ANIMATED_MOVIES_GUIDE.h1,
    description: TWO_D_ANIMATED_MOVIES_GUIDE.intro[0],
    coverTitle: "Dilili in Paris",
    wip: true,
    publishedAt: "2026-12-02",
    updatedAt: "2026-12-02",
  },
  {
    slug: FILMS_LIKE_FANTASTIC_MR_FOX_GUIDE.slug,
    href: `/guides/${FILMS_LIKE_FANTASTIC_MR_FOX_GUIDE.slug}`,
    label: "9 Movies Like Fantastic Mr. Fox",
    title: FILMS_LIKE_FANTASTIC_MR_FOX_GUIDE.h1,
    description: FILMS_LIKE_FANTASTIC_MR_FOX_GUIDE.intro[0],
    coverTitle: FILMS_LIKE_FANTASTIC_MR_FOX_GUIDE.anchorTitle,
    wip: true,
    publishedAt: "2026-12-02",
    updatedAt: "2026-12-03",
  },
  {
    slug: FILMS_LIKE_A_SILENT_VOICE_GUIDE.slug,
    href: `/guides/${FILMS_LIKE_A_SILENT_VOICE_GUIDE.slug}`,
    label: "9 Movies Like A Silent Voice",
    title: FILMS_LIKE_A_SILENT_VOICE_GUIDE.h1,
    description: FILMS_LIKE_A_SILENT_VOICE_GUIDE.intro[0],
    coverTitle: FILMS_LIKE_A_SILENT_VOICE_GUIDE.anchorTitle,
    wip: true,
    publishedAt: "2026-12-02",
    updatedAt: "2026-12-02",
  },
];

/**
 * Guides shown on the /guides index. In development, prepends WIP drafts
 * (not sitemap / production). Production and tests keep PUBLIC_GUIDE_LINKS only.
 *
 * @returns {PublicGuideLink[]}
 */
export function getGuidesIndexLinks() {
  if (process.env.NODE_ENV !== "development") {
    return PUBLIC_GUIDE_LINKS;
  }
  const publicSlugs = new Set(PUBLIC_GUIDE_LINKS.map((guide) => guide.slug));
  const wipOnly = WIP_GUIDE_LINKS.filter((guide) => !publicSlugs.has(guide.slug));
  return [...wipOnly, ...PUBLIC_GUIDE_LINKS];
}

/**
 * @param {string | null | undefined} slug
 * @returns {(typeof PUBLIC_GUIDE_LINKS)[number] | null}
 */
export function findPublicGuideLinkBySlug(slug) {
  const exact = String(slug ?? "").trim();
  if (!exact) {
    return null;
  }
  return (
    getGuidesIndexLinks().find((guide) => guide.slug === exact) ??
    PUBLIC_GUIDE_LINKS.find((guide) => guide.slug === exact) ??
    null
  );
}
