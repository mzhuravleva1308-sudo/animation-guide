"use client";

import { useEffect, useRef, useState } from "react";
import { CircleCheck, LoaderCircle } from "lucide-react";
import type { PersonalRankingStatus as PersonalRankingStatusValue } from "@/lib/personal-ranking-status.mjs";

const UPDATED_STATUS_VISIBLE_MS = 30_000;

type PersonalRankingStatusProps = {
  status: PersonalRankingStatusValue;
};

function isStatusSeen(node: HTMLElement) {
  if (document.visibilityState !== "visible") {
    return false;
  }

  const rect = node.getBoundingClientRect();
  return rect.bottom > 0 && rect.top < window.innerHeight && rect.height > 0;
}

export default function PersonalRankingStatus({
  status,
}: PersonalRankingStatusProps) {
  const updatedRef = useRef<HTMLDivElement>(null);
  const [trackedStatus, setTrackedStatus] = useState(status);
  const [updatedHidden, setUpdatedHidden] = useState(false);

  if (trackedStatus !== status) {
    setTrackedStatus(status);
    setUpdatedHidden(false);
  }

  useEffect(() => {
    if (status !== "updated" || updatedHidden) {
      return;
    }

    const node = updatedRef.current;
    if (!node) {
      return;
    }

    let hideTimer: number | undefined;
    let seen = false;

    const startHideTimer = () => {
      if (seen) {
        return;
      }
      seen = true;
      hideTimer = window.setTimeout(() => {
        setUpdatedHidden(true);
      }, UPDATED_STATUS_VISIBLE_MS);
    };

    const maybeStartHideTimer = () => {
      if (isStatusSeen(node)) {
        startHideTimer();
      }
    };

    if (typeof IntersectionObserver === "undefined") {
      maybeStartHideTimer();
      document.addEventListener("visibilitychange", maybeStartHideTimer);
      return () => {
        document.removeEventListener("visibilitychange", maybeStartHideTimer);
        if (hideTimer != null) {
          window.clearTimeout(hideTimer);
        }
      };
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          maybeStartHideTimer();
        }
      },
      { threshold: 0.5 }
    );

    observer.observe(node);
    document.addEventListener("visibilitychange", maybeStartHideTimer);
    maybeStartHideTimer();

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", maybeStartHideTimer);
      if (hideTimer != null) {
        window.clearTimeout(hideTimer);
      }
    };
  }, [status, updatedHidden]);

  if (status === "updating") {
    return (
      <div
        className="mb-5"
        data-testid="personal-ranking-status"
        data-status="updating"
        aria-live="polite"
      >
        <p className="flex items-center gap-2 font-sans text-[14px] font-medium leading-snug tracking-tight text-[#5c5d6e] antialiased [font-synthesis:none]">
          <LoaderCircle
            size={16}
            strokeWidth={2}
            aria-hidden="true"
            className="shrink-0 animate-spin text-[#8b8c9e]"
          />
          Updating recommendations based on your ratings…
        </p>
        <p className="mt-1 pl-6 font-sans text-[12px] font-normal leading-snug tracking-tight text-[#8b8c9e] antialiased [font-synthesis:none]">
          This usually takes a couple of minutes.
        </p>
      </div>
    );
  }

  if (updatedHidden) {
    return null;
  }

  return (
    <div
      ref={updatedRef}
      className="mb-5"
      data-testid="personal-ranking-status"
      data-status="updated"
      aria-live="polite"
    >
      <p className="flex items-center gap-2 font-sans text-[14px] font-medium leading-snug tracking-tight text-[#5c5d6e] antialiased [font-synthesis:none]">
        <CircleCheck
          size={16}
          strokeWidth={2}
          aria-hidden="true"
          className="shrink-0 text-[#6d5bb5]"
        />
        Recommendations updated based on your ratings
      </p>
    </div>
  );
}
