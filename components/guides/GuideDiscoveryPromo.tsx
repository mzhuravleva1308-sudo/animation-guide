"use client";

import Link from "next/link";
import { guideDiscoveryDisplayFont } from "@/components/guides/GuideDiscoveryHero";
import { captureGuideClick } from "@/lib/guides/capture-guide-click";
import { markScrollHomeToTop } from "@/lib/scroll-home-to-top";

export type GuideDiscoveryPromoContent = {
  eyebrow: string;
  heading: string;
  body: string;
  ctaHref: string;
  ctaLabel: string;
  imageSrc: string;
  imageAlt: string;
};

type GuideDiscoveryPromoProps = {
  content: GuideDiscoveryPromoContent;
  guidePath: string;
};

export default function GuideDiscoveryPromo({
  content,
  guidePath,
}: GuideDiscoveryPromoProps) {
  return (
    <section
      data-testid="guide-discovery-promo"
      className={`${guideDiscoveryDisplayFont.variable} relative mt-16 overflow-hidden rounded-[1.75rem] bg-[#f1e8dc] shadow-[0_12px_36px_-18px_rgba(48,36,24,0.28)]`}
    >
      <div className="grid items-center md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:gap-0 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.25fr)]">
        <div className="min-w-0 px-6 pb-2 pt-9 sm:px-8 sm:pt-10 md:pr-2 md:pl-9 md:py-10 lg:pr-1 lg:pl-11 lg:py-11">
          <p className="font-sans text-[11px] font-semibold tracking-[0.18em] text-[#8a6b52] uppercase">
            {content.eyebrow}
          </p>
          <h2
            className={`${guideDiscoveryDisplayFont.className} mt-3 text-[clamp(1.45rem,5.6vw,1.95rem)] font-semibold leading-[1.12] tracking-[-0.02em] text-[#1c1916] md:max-w-[15ch] md:text-[2.05rem] lg:text-[2.15rem]`}
          >
            {content.heading}
          </h2>
          <div className="mt-4 max-w-[34rem] space-y-3">
            {content.body.split(/\n\n+/).map((paragraph) => (
              <p
                key={paragraph.slice(0, 24)}
                className="font-sans text-[16px] font-normal leading-[1.65] text-[#4a4b5c] antialiased [font-synthesis:none]"
              >
                {paragraph}
              </p>
            ))}
          </div>
          <Link
            href={content.ctaHref}
            data-testid="guide-cta"
            scroll
            onClick={() => {
              captureGuideClick({
                guidePath,
                target: "cta",
                href: content.ctaHref,
                label: content.ctaLabel,
              });
              markScrollHomeToTop();
              window.scrollTo(0, 0);
            }}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#2a2622] px-5 py-2.5 font-sans text-[14px] font-medium text-[#f7f2ea] transition hover:bg-[#1c1916]"
          >
            <span>{content.ctaLabel}</span>
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              fill="none"
              className="h-3.5 w-3.5 shrink-0"
            >
              <path
                d="M4.5 11.5 11.5 4.5M6.5 4.5h5v5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
        </div>

        <div className="min-w-0 overflow-visible px-0 pb-7 pt-5 opacity-[0.9] sm:pb-8 md:flex md:items-center md:py-6 md:opacity-[0.86] lg:py-7">
          <img
            src={content.imageSrc}
            alt={content.imageAlt}
            width={1024}
            height={512}
            decoding="async"
            loading="lazy"
            className="mx-auto h-auto w-[108%] max-w-none -translate-x-[1%] object-contain brightness-[1] contrast-[0.96] saturate-[0.9] sm:w-[106%] md:mx-0 md:w-[106%] md:translate-x-[1.5%] md:saturate-[0.88] lg:w-[108%] lg:translate-x-[2%]"
          />
        </div>
      </div>
    </section>
  );
}
