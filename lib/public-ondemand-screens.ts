import type { Metadata } from "next";
import type { ComponentType } from "react";
import type { PublicScreenProps } from "@/lib/public-screen-props";

type PublicScreenModule = {
  default: ComponentType<PublicScreenProps>;
  metadata?: Metadata;
  generateMetadata?: () => Promise<Metadata> | Metadata;
};

const PUBLIC_SCREEN_LOADERS: Record<string, () => Promise<PublicScreenModule>> = {
  "/": () => import("@/app/(catalog)/screen"),
  "/guides": () => import("@/app/guides/screen"),
  "/festivals": () => import("@/app/festivals/screen"),
  "/festivals/2026": () => import("@/app/festivals/2026/screen"),
  "/privacy": () => import("@/app/privacy/screen"),
  "/contact": () => import("@/app/contact/screen"),
  "/lab/hero": () => import("@/app/lab/hero/screen"),
  "/guides/2d-animated-movies": () => import("@/app/guides/2d-animated-movies/screen"),
  "/guides/adam-elliot-movies": () => import("@/app/guides/adam-elliot-movies/screen"),
  "/guides/adult-animated-movies": () => import("@/app/guides/adult-animated-movies/screen"),
  "/guides/animated-movies-for-ages-3-6": () => import("@/app/guides/animated-movies-for-ages-3-6/screen"),
  "/guides/animated-movies-for-ages-7-8": () => import("@/app/guides/animated-movies-for-ages-7-8/screen"),
  "/guides/animated-movies-for-ages-9-11": () => import("@/app/guides/animated-movies-for-ages-9-11/screen"),
  "/guides/animation-styles": () => import("@/app/guides/animation-styles/screen"),
  "/guides/beautiful-animated-films": () => import("@/app/guides/beautiful-animated-films/screen"),
  "/guides/best-animated-movies-2025": () => import("@/app/guides/best-animated-movies-2025/screen"),
  "/guides/best-animated-movies-2026": () => import("@/app/guides/best-animated-movies-2026/screen"),
  "/guides/best-animated-movies-for-adults": () => import("@/app/guides/best-animated-movies-for-adults/screen"),
  "/guides/best-animated-feature-winners": () => import("@/app/guides/best-animated-feature-winners/screen"),
  "/guides/best-family-animated-movies": () => import("@/app/guides/best-family-animated-movies/screen"),
  "/guides/best-stop-motion-movies": () => import("@/app/guides/best-stop-motion-movies/screen"),
  "/guides/christmas-new-year-animated-films": () => import("@/app/guides/christmas-new-year-animated-films/screen"),
  "/guides/claude-barras-movies": () => import("@/app/guides/claude-barras-movies/screen"),
  "/guides/clay-animation-movies": () => import("@/app/guides/clay-animation-movies/screen"),
  "/guides/films-like-a-silent-voice": () => import("@/app/guides/films-like-a-silent-voice/screen"),
  "/guides/films-like-coraline": () => import("@/app/guides/films-like-coraline/screen"),
  "/guides/films-like-fantastic-mr-fox": () => import("@/app/guides/films-like-fantastic-mr-fox/screen"),
  "/guides/films-like-flow": () => import("@/app/guides/films-like-flow/screen"),
  "/guides/films-like-spirited-away": () => import("@/app/guides/films-like-spirited-away/screen"),
  "/guides/french-animated-films": () => import("@/app/guides/french-animated-films/screen"),
  "/guides/funny-animated-movies": () => import("@/app/guides/funny-animated-movies/screen"),
  "/guides/gints-zilbalodis-movies": () => import("@/app/guides/gints-zilbalodis-movies/screen"),
  "/guides/how-to-find-animation-youll-love": () => import("@/app/guides/how-to-find-animation-youll-love/screen"),
  "/guides/indie-animated-movies-beyond-studios": () => import("@/app/guides/indie-animated-movies-beyond-studios/screen"),
  "/guides/hand-drawn-animated-films": () => import("@/app/guides/hand-drawn-animated-films/screen"),
  "/guides/korean-animated-movies": () => import("@/app/guides/korean-animated-movies/screen"),
  "/guides/rotoscope-animation-movies": () => import("@/app/guides/rotoscope-animation-movies/screen"),
  "/guides/stop-motion-animated-movies": () => import("@/app/guides/stop-motion-animated-movies/screen"),
  "/guides/animation-filmmakers": () => import("@/app/guides/animation-filmmakers/screen"),
  "/guides/michael-dudok-de-wit-movies": () => import("@/app/guides/michael-dudok-de-wit-movies/screen"),
  "/guides/nick-park-movies": () => import("@/app/guides/nick-park-movies/screen"),
  "/guides/sad-animated-movies": () => import("@/app/guides/sad-animated-movies/screen"),
  "/guides/spanish-animated-movies": () => import("@/app/guides/spanish-animated-movies/screen"),
  "/guides/strange-festival-animated-movies": () => import("@/app/guides/strange-festival-animated-movies/screen"),
  "/guides/sylvain-chomet-movies": () => import("@/app/guides/sylvain-chomet-movies/screen"),
  "/guides/tomm-moore-movies": () => import("@/app/guides/tomm-moore-movies/screen"),
  "/festivals/2021/annecy": () => import("@/app/festivals/2021/annecy/screen"),
  "/festivals/2022/annecy": () => import("@/app/festivals/2022/annecy/screen"),
  "/festivals/2023/annecy": () => import("@/app/festivals/2023/annecy/screen"),
  "/festivals/2024/annecy": () => import("@/app/festivals/2024/annecy/screen"),
  "/festivals/2025/annecy": () => import("@/app/festivals/2025/annecy/screen"),
  "/festivals/2026/annecy": () => import("@/app/festivals/2026/annecy/screen"),
  "/festivals/2026/ottawa": () => import("@/app/festivals/2026/ottawa/screen"),
  "/festivals/2026/stuttgart": () => import("@/app/festivals/2026/stuttgart/screen"),
  "/festivals/2026/zagreb": () => import("@/app/festivals/2026/zagreb/screen"),
};

export function publicPathFromSegments(segments: string[] | undefined) {
  if (!segments || segments.length === 0) return "/";
  return `/${segments.join("/")}`;
}

export async function loadPublicScreen(pathname: string) {
  const load = PUBLIC_SCREEN_LOADERS[pathname];
  if (!load) return null;
  return load();
}

export function listPublicScreenPaths() {
  return Object.keys(PUBLIC_SCREEN_LOADERS);
}

