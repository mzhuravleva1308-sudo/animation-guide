import { ADAM_ELLIOT_MOVIES_GUIDE } from "./adam-elliot-movies.mjs";
import { ALBERTO_VAZQUEZ_MOVIES_GUIDE } from "./alberto-vazquez-movies.mjs";
import { ANCA_DAMIAN_MOVIES_GUIDE } from "./anca-damian-movies.mjs";
import { CLAUDE_BARRAS_MOVIES_GUIDE } from "./claude-barras-movies.mjs";
import { GINTS_ZILBALODIS_MOVIES_GUIDE } from "./gints-zilbalodis-movies.mjs";
import { HENRY_SELICK_MOVIES_GUIDE } from "./henry-selick-movies.mjs";
import { HIROMASA_YONEBAYASHI_MOVIES_GUIDE } from "./hiromasa-yonebayashi-movies.mjs";
import { ISAO_TAKAHATA_MOVIES_GUIDE } from "./isao-takahata-movies.mjs";
import { MASAAKI_YUASA_MOVIES_GUIDE } from "./masaaki-yuasa-movies.mjs";
import { MICHAEL_DUDOK_DE_WIT_MOVIES_GUIDE } from "./michael-dudok-de-wit-movies.mjs";
import { MICHEL_OCELOT_MOVIES_GUIDE } from "./michel-ocelot-movies.mjs";
import { NAOKO_YAMADA_MOVIES_GUIDE } from "./naoko-yamada-movies.mjs";
import { NICK_PARK_MOVIES_GUIDE } from "./nick-park-movies.mjs";
import { NORA_TWOMEY_MOVIES_GUIDE } from "./nora-twomey-movies.mjs";
import { GUIDES_INDEX_PATH } from "./public-guide-links.mjs";
import { SIGNE_BAUMANE_MOVIES_GUIDE } from "./signe-baumane-movies.mjs";
import { SYLVAIN_CHOMET_MOVIES_GUIDE } from "./sylvain-chomet-movies.mjs";
import { TOMM_MOORE_MOVIES_GUIDE } from "./tomm-moore-movies.mjs";

export const ANIMATION_FILMMAKERS_PATH = "/guides/animation-filmmakers";
export const ANIMATION_FILMMAKERS_BREADCRUMB_LABEL = "Animation Filmmakers";

const FILMMAKER_GUIDE_SLUGS = new Set([
  ADAM_ELLIOT_MOVIES_GUIDE.slug,
  ALBERTO_VAZQUEZ_MOVIES_GUIDE.slug,
  ANCA_DAMIAN_MOVIES_GUIDE.slug,
  CLAUDE_BARRAS_MOVIES_GUIDE.slug,
  GINTS_ZILBALODIS_MOVIES_GUIDE.slug,
  HENRY_SELICK_MOVIES_GUIDE.slug,
  HIROMASA_YONEBAYASHI_MOVIES_GUIDE.slug,
  ISAO_TAKAHATA_MOVIES_GUIDE.slug,
  MASAAKI_YUASA_MOVIES_GUIDE.slug,
  MICHAEL_DUDOK_DE_WIT_MOVIES_GUIDE.slug,
  MICHEL_OCELOT_MOVIES_GUIDE.slug,
  NAOKO_YAMADA_MOVIES_GUIDE.slug,
  NICK_PARK_MOVIES_GUIDE.slug,
  NORA_TWOMEY_MOVIES_GUIDE.slug,
  SIGNE_BAUMANE_MOVIES_GUIDE.slug,
  SYLVAIN_CHOMET_MOVIES_GUIDE.slug,
  TOMM_MOORE_MOVIES_GUIDE.slug,
]);

/**
 * @param {{ slug?: string } | null | undefined} guide
 */
export function isFilmmakerGuide(guide) {
  return FILMMAKER_GUIDE_SLUGS.has(String(guide?.slug ?? ""));
}

/**
 * Current crumb label: filmmaker name when the article has a portrait,
 * otherwise the page heading.
 *
 * @param {{ h1?: string, portrait?: { alt?: string } | null }} guide
 */
export function filmmakerGuideCurrentCrumb(guide) {
  const portraitName = String(guide?.portrait?.alt ?? "").trim();
  if (portraitName) return portraitName;
  return String(guide?.h1 ?? "")
    .replace(/\s+Movies$/i, "")
    .trim();
}

/**
 * Parent crumbs for a filmmaker article: Guides → Animation Filmmakers.
 *
 * @returns {{ href: string, label: string }[]}
 */
export function filmmakerGuideParentCrumbs() {
  return [
    { href: GUIDES_INDEX_PATH, label: "Guides" },
    {
      href: ANIMATION_FILMMAKERS_PATH,
      label: ANIMATION_FILMMAKERS_BREADCRUMB_LABEL,
    },
  ];
}
