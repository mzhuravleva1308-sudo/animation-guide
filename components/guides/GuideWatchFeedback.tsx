"use client";

import { useEffect, useState } from "react";
import { GUIDE_DISPLAY_H2_CLASS } from "@/components/guides/guide-display-font";
import { captureAnalyticsEvent } from "@/lib/analytics";

const ANSWERS = [
  { value: "yes", label: "Yes" },
  { value: "maybe", label: "Maybe" },
  { value: "no", label: "No" },
] as const;

type Answer = (typeof ANSWERS)[number]["value"];

type GuideWatchFeedbackProps = {
  guidePath: string;
};

function storageKey(guidePath: string) {
  return `resonale:guide-watch-feedback:${guidePath}`;
}

export default function GuideWatchFeedback({
  guidePath,
}: GuideWatchFeedbackProps) {
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(storageKey(guidePath));
      if (saved === "yes" || saved === "maybe" || saved === "no") {
        setAnswer(saved);
      }
    } catch {
      // sessionStorage may be unavailable; ignore.
    }
    setReady(true);
  }, [guidePath]);

  function handleAnswer(next: Answer) {
    if (answer) {
      return;
    }
    setAnswer(next);
    try {
      sessionStorage.setItem(storageKey(guidePath), next);
    } catch {
      // ignore
    }
    captureAnalyticsEvent("guide_watch_feedback", {
      answer: next,
      guide_path: guidePath,
      source_path: guidePath,
    });
  }

  if (!ready) {
    return (
      <div
        data-testid="guide-watch-feedback"
        className="mt-12"
        aria-hidden="true"
      />
    );
  }

  return (
    <section
      data-testid="guide-watch-feedback"
      className="mt-12 rounded-2xl border border-[#d9d6e8] bg-[#f3f2f8] px-5 py-6 sm:px-7 sm:py-7"
      aria-label="Did you find something you'd like to watch?"
    >
      <p className="font-sans text-[11px] font-semibold tracking-[0.18em] text-[#7a7b90] uppercase">
        Quick question
      </p>
      <p
        data-testid="guide-watch-feedback-question"
        className={`${GUIDE_DISPLAY_H2_CLASS} mt-2 max-w-[22ch] sm:max-w-none`}
      >
        Did you find something you&apos;d like to watch?
      </p>

      {answer ? (
        <p
          data-testid="guide-watch-feedback-thanks"
          className="mt-4 font-sans text-[16px] font-normal leading-[1.65] text-[#4a4b5c] antialiased [font-synthesis:none]"
        >
          Thanks — that helps.
        </p>
      ) : (
        <div
          role="group"
          aria-label="Choose an answer"
          className="mt-5 flex flex-wrap gap-2.5"
        >
          {ANSWERS.map((option) => (
            <button
              key={option.value}
              type="button"
              data-testid={`guide-watch-feedback-${option.value}`}
              onClick={() => handleAnswer(option.value)}
              className="inline-flex min-w-[4.75rem] items-center justify-center rounded-full border border-[#1A1B2E]/18 bg-white px-5 py-2.5 font-sans text-[14px] font-medium text-[#1A1B2E] antialiased transition hover:border-[#1A1B2E]/35 hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A1B2E] [font-synthesis:none]"
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
