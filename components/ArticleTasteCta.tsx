"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import {
  ARTICLE_TASTE_CTA_COPY,
  ARTICLE_TASTE_INLINE_CTA_COPY,
} from "@/lib/article-taste-cta";

type ArticleTasteInlineCopy = {
  heading: string;
  body: string;
  ctaLabel: string;
};

type ArticleTasteCtaProps = {
  onGetStarted?: () => void;
  disabled?: boolean;
  variant?: "banner" | "inline";
  copy?: ArticleTasteInlineCopy;
};

export default function ArticleTasteCta({
  onGetStarted,
  disabled = false,
  variant = "banner",
  copy = ARTICLE_TASTE_INLINE_CTA_COPY,
}: ArticleTasteCtaProps) {
  if (variant === "inline") {
    return (
      <section
        className="flex w-full flex-col items-start rounded-2xl border border-[#ddd6f0] bg-[#f3effb] px-5 py-6 sm:px-7 sm:py-7"
        data-testid="article-taste-cta"
        data-variant="inline"
      >
        <span
          aria-hidden="true"
          className="h-[3px] w-8 rounded-full bg-[#7b6bb8]"
        />
        <p className="mt-4 font-sans text-[20px] font-semibold leading-[1.28] tracking-tight text-[#1A1B2E] antialiased [font-synthesis:none] sm:text-[22px]">
          {copy.heading}
        </p>
        <p className="mt-2.5 max-w-[36rem] font-sans text-[16px] font-normal leading-[1.55] text-[#4a4b5c] antialiased [font-synthesis:none]">
          {copy.body}
        </p>
        <button
          type="button"
          onClick={onGetStarted}
          disabled={disabled || !onGetStarted}
          className="mt-5 inline-flex h-11 w-auto items-center justify-center gap-1.5 rounded-full bg-[#7b6bb8] px-4 font-sans text-[15px] font-semibold tracking-tight text-white transition hover:bg-[#6f60ad] disabled:cursor-default disabled:opacity-60 sm:px-5"
          data-testid="article-taste-cta-get-started"
        >
          <span>{copy.ctaLabel}</span>
          <ArrowRight
            className="h-3.5 w-3.5 shrink-0"
            strokeWidth={2}
            aria-hidden="true"
          />
        </button>
      </section>
    );
  }

  return (
    <section
      className="flex w-full flex-col items-start"
      data-testid="article-taste-cta"
      data-variant="banner"
    >
      <span
        aria-hidden="true"
        className="h-[3px] w-8 rounded-full bg-[#b7aee0]"
      />
      <h2 className="mt-5 font-sans text-[26px] font-semibold leading-[1.18] tracking-tight text-[#1A1B2E] antialiased [font-synthesis:none] sm:text-[30px]">
        {ARTICLE_TASTE_CTA_COPY.headingLines.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </h2>
      <p className="mt-4 max-w-[36rem] font-sans text-[16px] font-normal leading-[1.65] text-[#6b7280] antialiased [font-synthesis:none]">
        {ARTICLE_TASTE_CTA_COPY.body}
      </p>
      <button
        type="button"
        onClick={onGetStarted}
        disabled={disabled || !onGetStarted}
        className="mt-6 inline-flex h-11 w-auto items-center justify-center gap-1.5 rounded-full bg-[#7b6bb8] px-4 font-sans text-[15px] font-semibold tracking-tight text-white transition hover:bg-[#6f60ad] disabled:cursor-default disabled:opacity-60 sm:px-5"
        data-testid="article-taste-cta-get-started"
      >
        <Sparkles className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span>{ARTICLE_TASTE_CTA_COPY.ctaLabel}</span>
        <ArrowRight className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      </button>
    </section>
  );
}
