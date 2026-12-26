"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CircleCheck, LoaderCircle } from "lucide-react";
import {
  personalRankingUpdatedStorageKey,
  readPersonalRankingUpdatedRecord,
  remainingPersonalRankingUpdatedMs,
  writePersonalRankingUpdatedRecord,
  type PersonalRankingStatus as PersonalRankingStatusValue,
} from "@/lib/personal-ranking-status.mjs";

type PersonalRankingStatusProps = {
  status: PersonalRankingStatusValue;
  profileId?: string | null;
  rankingGeneration?: string | null;
};

function isStatusSeen(node: HTMLElement) {
  if (document.visibilityState !== "visible") {
    return false;
  }

  const rect = node.getBoundingClientRect();
  return rect.bottom > 0 && rect.top < window.innerHeight && rect.height > 0;
}

function readStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function subscribeToUpdatedBannerStorage(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  return () => window.removeEventListener("storage", onStoreChange);
}

function isUpdatedBannerDismissed(storageKey: string | null) {
  if (!storageKey) {
    return false;
  }
  const record = readPersonalRankingUpdatedRecord(readStorage(), storageKey);
  return remainingPersonalRankingUpdatedMs(record) <= 0;
}

export default function PersonalRankingStatus({
  status,
  profileId = null,
  rankingGeneration = null,
}: PersonalRankingStatusProps) {
  const updatedRef = useRef<HTMLDivElement>(null);
  const storageKey = personalRankingUpdatedStorageKey(
    profileId,
    rankingGeneration
  );
  const storedDismissed = useSyncExternalStore(
    subscribeToUpdatedBannerStorage,
    () => isUpdatedBannerDismissed(storageKey),
    () => true
  );
  const [trackedKey, setTrackedKey] = useState(
    `${status}:${storageKey ?? ""}`
  );
  const [updatedHidden, setUpdatedHidden] = useState(false);

  const nextKey = `${status}:${storageKey ?? ""}`;
  if (trackedKey !== nextKey) {
    setTrackedKey(nextKey);
    setUpdatedHidden(false);
  }

  const hidden = storedDismissed || updatedHidden;

  useEffect(() => {
    if (status !== "updated" || hidden) {
      return;
    }

    const node = updatedRef.current;
    if (!node) {
      return;
    }

    let hideTimer: number | undefined;
    let seen = false;

    const persistSeen = (seenAt: number) => {
      writePersonalRankingUpdatedRecord(readStorage(), storageKey, {
        seenAt,
        dismissed: false,
      });
    };

    const persistDismissed = (seenAt: number | null) => {
      writePersonalRankingUpdatedRecord(readStorage(), storageKey, {
        seenAt,
        dismissed: true,
      });
      setUpdatedHidden(true);
    };

    const startHideTimer = () => {
      if (seen) {
        return;
      }
      seen = true;
      const existing = readPersonalRankingUpdatedRecord(
        readStorage(),
        storageKey
      );
      const seenAt = existing.seenAt ?? Date.now();
      persistSeen(seenAt);
      const remaining = remainingPersonalRankingUpdatedMs({
        seenAt,
        dismissed: existing.dismissed,
      });
      if (remaining <= 0) {
        persistDismissed(seenAt);
        return;
      }
      hideTimer = window.setTimeout(() => {
        persistDismissed(seenAt);
      }, remaining);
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
  }, [status, hidden, storageKey]);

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

  if (hidden) {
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
