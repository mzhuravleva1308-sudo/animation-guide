import localFont from "next/font/local";

/**
 * Shared display face for guide / festival document titles and section headings.
 * Self-hosted — next/font/google downloads at build time and Turbopack can fail
 * Vercel builds with a misleading "Module not found" when gstatic 404s.
 */
export const guideDisplayFont = localFont({
  src: [
    {
      path: "../../app/fonts/cormorant-garamond/latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../app/fonts/cormorant-garamond/latin-500-italic.woff2",
      weight: "500",
      style: "italic",
    },
    {
      path: "../../app/fonts/cormorant-garamond/latin-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../app/fonts/cormorant-garamond/latin-600-italic.woff2",
      weight: "600",
      style: "italic",
    },
    {
      path: "../../app/fonts/cormorant-garamond/latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
    {
      path: "../../app/fonts/cormorant-garamond/latin-700-italic.woff2",
      weight: "700",
      style: "italic",
    },
  ],
  display: "swap",
  variable: "--font-guide-discovery",
});

export const GUIDE_DISPLAY_H1_CLASS = `${guideDisplayFont.className} mt-3 text-[30px] font-semibold leading-[1.15] tracking-[-0.015em] text-[#1A1B2E] antialiased [font-synthesis:none] sm:text-[34px]`;

export const GUIDE_DISPLAY_H1_COLLAGE_CLASS = `${guideDisplayFont.className} mt-3 text-[30px] font-semibold leading-[1.15] tracking-[-0.015em] text-[#1A1B2E] antialiased [font-synthesis:none] sm:text-[34px] lg:text-[38px]`;

export const GUIDE_DISPLAY_H2_CLASS = `${guideDisplayFont.className} text-[22px] font-semibold leading-[1.2] tracking-[-0.01em] text-[#1A1B2E] antialiased [font-synthesis:none] sm:text-[24px]`;
