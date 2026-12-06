"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { captureGuideClick } from "@/lib/guides/capture-guide-click";

const MARKDOWN_LINK_RE =
  /\[([^\]]+)\]\(((?:\/[^)\s]+)|(?:https?:\/\/[^)\s]+))\)/g;

function isExternalHref(href: string): boolean {
  return /^https?:\/\//.test(href);
}

type GuideProseTextProps = {
  text: string;
  guidePath?: string;
};

/**
 * Guide prose with optional `[label](/path)` or `[label](https://…)` links.
 */
export default function GuideProseText({
  text,
  guidePath = "",
}: GuideProseTextProps) {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  function trackProseLink(href: string, label: string, external: boolean) {
    if (!guidePath) return;
    captureGuideClick({
      guidePath,
      target: external ? "prose_external_link" : "prose_link",
      href,
      label,
    });
  }

  MARKDOWN_LINK_RE.lastIndex = 0;
  while ((match = MARKDOWN_LINK_RE.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const label = match[1];
    const href = match[2];
    if (isExternalHref(href)) {
      nodes.push(
        <a
          key={`guide-prose-link-${key}`}
          href={href}
          target="_blank"
          rel="noreferrer"
          data-testid="guide-prose-external-link"
          onClick={() => trackProseLink(href, label, true)}
          className="underline decoration-[#c5c2d6] underline-offset-2 transition hover:text-[#1A1B2E] hover:decoration-[#1A1B2E]"
        >
          {label}
        </a>
      );
    } else {
      nodes.push(
        <Link
          key={`guide-prose-link-${key}`}
          href={href}
          data-testid="guide-prose-link"
          onClick={() => trackProseLink(href, label, false)}
          className="underline decoration-[#c5c2d6] underline-offset-2 transition hover:text-[#1A1B2E] hover:decoration-[#1A1B2E]"
        >
          {label}
        </Link>
      );
    }
    key += 1;
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return <>{nodes}</>;
}
