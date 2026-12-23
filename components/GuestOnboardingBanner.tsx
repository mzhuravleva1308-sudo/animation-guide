"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import { GUEST_ONBOARDING_BANNER_COPY } from "@/lib/guest-onboarding";

type GuestOnboardingBannerProps = {
  onGetStarted?: () => void;
  disabled?: boolean;
};

export default function GuestOnboardingBanner({
  onGetStarted,
  disabled = false,
}: GuestOnboardingBannerProps) {
  return (
    <section
      className="flex w-full max-w-[28.5rem] flex-col items-start"
      data-testid="guest-onboarding-banner"
    >
      <button
        type="button"
        onClick={onGetStarted}
        disabled={disabled || !onGetStarted}
        className="inline-flex h-9 w-auto items-center justify-center gap-1.5 rounded-full bg-[#7b6bb8] px-3.5 font-sans text-[14px] font-semibold tracking-tight text-white transition hover:bg-[#6f60ad] disabled:cursor-default disabled:opacity-60 sm:h-9 sm:px-4 sm:text-[15px]"
        data-testid="guest-onboarding-get-started"
      >
        <Sparkles className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span>{GUEST_ONBOARDING_BANNER_COPY.title}</span>
        <ArrowRight className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      </button>
      <p className="mt-1.5 max-w-[26rem] font-sans text-[13px] font-normal leading-snug tracking-tight text-[#8b8c9e]">
        {GUEST_ONBOARDING_BANNER_COPY.subtitle}
      </p>
    </section>
  );
}
