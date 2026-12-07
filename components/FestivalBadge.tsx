"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { festivalBadgeFromId } from "@/lib/festival-badge";
import type {
  FestivalBadge as FestivalBadgeType,
  FestivalBadgeId,
} from "@/types/festival-badge";

const LAUREL_BRANCH_ASSET = "/assets/laurel-branch-left.svg";
const SINGLE_LINE_MOBILE_MQ = "(max-width: 899px)";

function hydrateFestivalBadge(badge: FestivalBadgeType): FestivalBadgeType {
  // Catalog ships id+label only; restore tooltip copy from the shared registry.
  if (badge.fullName && badge.description) {
    return badge;
  }
  try {
    const base = festivalBadgeFromId(badge.id as FestivalBadgeId);
    return {
      ...base,
      label: badge.label || base.label,
    };
  } catch {
    return badge;
  }
}

function LaurelBranch({ mirrored = false }: { mirrored?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`h-5 w-2.5 shrink-0 bg-current ${
        mirrored ? "scale-x-[-1]" : ""
      }`}
      style={{
        maskImage: `url("${LAUREL_BRANCH_ASSET}")`,
        maskRepeat: "no-repeat",
        maskPosition: "center",
        maskSize: "100% 100%",
        WebkitMaskImage: `url("${LAUREL_BRANCH_ASSET}")`,
        WebkitMaskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
        WebkitMaskSize: "100% 100%",
      }}
    />
  );
}

function LaurelLeft() {
  return <LaurelBranch />;
}

function LaurelRight() {
  return <LaurelBranch mirrored />;
}

function FestivalBadgeItem({ badge }: { badge: FestivalBadgeType }) {
  const resolved = hydrateFestivalBadge(badge);
  const tooltipId = `festival-badge-tip-${resolved.id}`;
  const awardSeparator = " · ";
  const awardIndex = resolved.label.indexOf(awardSeparator);
  const festivalName =
    awardIndex >= 0 ? resolved.label.slice(0, awardIndex) : resolved.label;
  const awardLabel =
    awardIndex >= 0
      ? resolved.label.slice(awardIndex + awardSeparator.length)
      : null;

  return (
    <span className="group/badge relative inline-flex shrink-0">
      <span
        data-testid={`festival-badge-${resolved.id}`}
        tabIndex={0}
        aria-describedby={tooltipId}
        className="inline-flex shrink-0 cursor-help items-center gap-0.5 whitespace-nowrap text-xs font-medium text-[#8a5b2d] outline-none"
      >
        <LaurelLeft />
        <span className="whitespace-nowrap tracking-[0.02em]">
          {festivalName}
          {awardLabel ? (
            <span className="max-[899px]:hidden">
              {awardSeparator}
              {awardLabel}
            </span>
          ) : null}
        </span>
        <LaurelRight />
      </span>

      <span
        id={tooltipId}
        role="tooltip"
        className="pointer-events-none absolute right-0 top-[calc(100%+0.375rem)] z-20 w-max max-w-[16rem] scale-95 rounded-lg border border-gray-200 bg-white px-3 py-2 text-left opacity-0 shadow-lg transition duration-150 group-hover/badge:scale-100 group-hover/badge:opacity-100 group-focus-within/badge:scale-100 group-focus-within/badge:opacity-100"
      >
        <span className="block text-xs font-semibold leading-snug text-gray-900">
          {resolved.fullName}
        </span>
        {awardLabel ? (
          <span className="mt-1 block text-[11px] font-medium leading-snug text-gray-800">
            {awardLabel}
          </span>
        ) : null}
        <span className="mt-1 block text-[11px] leading-snug text-gray-600">
          {resolved.description}
        </span>
      </span>
    </span>
  );
}

export function FestivalBadgeList({ badges }: { badges: FestivalBadgeType[] }) {
  const listRef = useRef<HTMLUListElement | null>(null);
  const [visibleCount, setVisibleCount] = useState(badges.length);

  useLayoutEffect(() => {
    if (!listRef.current || badges.length === 0) {
      return;
    }

    let cancelled = false;

    function measure() {
      if (cancelled) return;
      const row = listRef.current;
      if (!row) return;

      if (!window.matchMedia(SINGLE_LINE_MOBILE_MQ).matches) {
        setVisibleCount(badges.length);
        return;
      }

      const items = Array.from(
        row.querySelectorAll(":scope > li")
      ) as HTMLElement[];
      if (!items.length) {
        return;
      }

      const previousHidden = items.map((item) => item.hidden);
      for (const item of items) {
        item.hidden = false;
      }

      const available = Math.floor(row.getBoundingClientRect().width);
      // Parent may not be laid out yet — wait for ResizeObserver, don't flash empty.
      if (available <= 0) {
        for (let index = 0; index < items.length; index += 1) {
          items[index].hidden = previousHidden[index] ?? false;
        }
        return;
      }

      const gap =
        Number.parseFloat(getComputedStyle(row).columnGap || "0") || 0;
      let used = 0;
      let fit = 0;

      for (let index = 0; index < items.length; index += 1) {
        const width = Math.ceil(items[index].getBoundingClientRect().width);
        const next = used + (index > 0 ? gap : 0) + width;
        if (next > available) {
          break;
        }
        used = next;
        fit = index + 1;
      }

      for (let index = 0; index < items.length; index += 1) {
        items[index].hidden = previousHidden[index] ?? false;
      }

      setVisibleCount(fit);
    }

    measure();

    if (typeof document !== "undefined" && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!cancelled) measure();
      });
    }

    const row = listRef.current;
    if (!row) {
      return;
    }

    const observer = new ResizeObserver(() => measure());
    observer.observe(row);
    window.addEventListener("resize", measure);

    return () => {
      cancelled = true;
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [badges]);

  if (!badges.length) {
    return null;
  }

  return (
    <ul
      ref={listRef}
      className="flex max-w-full flex-wrap items-center gap-x-1.5 gap-y-1 max-[899px]:flex-nowrap max-[899px]:overflow-hidden"
      data-testid="film-festival-badges"
      data-guide-click="festival_badge"
      aria-label="Festival recognitions"
    >
      {badges.map((badge, index) => (
        <li
          key={badge.id}
          hidden={index >= visibleCount}
          className="shrink-0"
        >
          <FestivalBadgeItem badge={badge} />
        </li>
      ))}
    </ul>
  );
}
