"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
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

type UpdatedBannerRecord = {
  seenAt: number | null;
  dismissed: boolean;
};

const UPDATED_BANNER_EVENT = "animationpre:ranking-updated";
const memoryRecords = new Map<string, UpdatedBannerRecord>();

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

function notifyUpdatedBannerStorage() {
  window.dispatchEvent(new Event(UPDATED_BANNER_EVENT));
}

function subscribeToUpdatedBannerStorage(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(UPDATED_BANNER_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(UPDATED_BANNER_EVENT, onStoreChange);
  };
}

function readUpdatedBannerRecord(storageKey: string | null): UpdatedBannerRecord {
  if (!storageKey) {
    return { seenAt: null, dismissed: false };
  }

  const stored = readPersonalRankingUpdatedRecord(readStorage(), storageKey);
  if (stored.dismissed || stored.seenAt) {
    memoryRecords.set(storageKey, stored);
    return stored;
  }

  return memoryRecords.get(storageKey) ?? stored;
}

function writeUpdatedBannerRecord(
  storageKey: string | null,
  record: UpdatedBannerRecord
) {
  if (!storageKey) {
    return;
  }

  memoryRecords.set(storageKey, record);
  writePersonalRankingUpdatedRecord(readStorage(), storageKey, record);
  notifyUpdatedBannerStorage();
}

function isUpdatedBannerDismissed(storageKey: string | null) {
  if (!storageKey) {
    return false;
  }
  return remainingPersonalRankingUpdatedMs(readUpdatedBannerRecord(storageKey)) <= 0;
}

function rankingUpdatedStorageKey(
  profileId: string | null | undefined,
  rankingGeneration: string | null | undefined
) {
  return (
    personalRankingUpdatedStorageKey(profileId, rankingGeneration) ??
    (rankingGeneration
      ? `animationpre:ranking-updated:pending:${rankingGeneration}`
      : null)
  );
}

export default function PersonalRankingStatus({
  status,
  profileId = null,
  rankingGeneration = null,
}: PersonalRankingStatusProps) {
  const [updatedNode, setUpdatedNode] = useState<HTMLDivElement | null>(null);
  const storageKey = rankingUpdatedStorageKey(profileId, rankingGeneration);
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
    if (status !== "updated" || hidden || !updatedNode) {
      return;
    }

    let hideTimer: number | undefined;
    let hideInterval: number | undefined;
    let seen = false;

    const persistDismissed = (seenAt: number | null) => {
      writeUpdatedBannerRecord(storageKey, {
        seenAt,
        dismissed: true,
      });
      setUpdatedHidden(true);
    };

    const hideIfExpired = () => {
      const existing = readUpdatedBannerRecord(storageKey);
      if (remainingPersonalRankingUpdatedMs(existing) > 0) {
        return false;
      }
      persistDismissed(existing.seenAt);
      return true;
    };

    const startHideTimer = () => {
      if (seen) {
        return;
      }
      seen = true;
      const existing = readUpdatedBannerRecord(storageKey);
      const seenAt = existing.seenAt ?? Date.now();
      writeUpdatedBannerRecord(storageKey, {
        seenAt,
        dismissed: existing.dismissed,
      });
      if (hideIfExpired()) {
        return;
      }
      const remaining = remainingPersonalRankingUpdatedMs({
        seenAt,
        dismissed: existing.dismissed,
      });
      hideTimer = window.setTimeout(() => {
        persistDismissed(seenAt);
      }, remaining);
      hideInterval = window.setInterval(() => {
        hideIfExpired();
      }, 1000);
    };

    const maybeStartHideTimer = () => {
      if (isStatusSeen(updatedNode)) {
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
        if (hideInterval != null) {
          window.clearInterval(hideInterval);
        }
      };
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          maybeStartHideTimer();
        }
      },
      { threshold: 0 }
    );

    observer.observe(updatedNode);
    document.addEventListener("visibilitychange", maybeStartHideTimer);
    maybeStartHideTimer();

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", maybeStartHideTimer);
      if (hideTimer != null) {
        window.clearTimeout(hideTimer);
      }
      if (hideInterval != null) {
        window.clearInterval(hideInterval);
      }
    };
  }, [status, hidden, storageKey, updatedNode]);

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
      ref={setUpdatedNode}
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
