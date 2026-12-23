"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import { ARTICLE_TASTE_CTA_COPY } from "@/lib/article-taste-cta";

type ArticleTasteCtaProps = {
  onGetStarted?: () => void;
  disabled?: boolean;
};

export default function ArticleTasteCta({
  onGetStarted,
  disabled = false,
}: ArticleTasteCtaProps) {
  return (
    <section
      className="flex w-full flex-col items-start"
      data-testid="article-taste-cta"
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
