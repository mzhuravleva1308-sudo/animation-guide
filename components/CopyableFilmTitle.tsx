"use client";

import { useState } from "react";

type CopyableFilmTitleProps = {
  title: string;
  className?: string;
};

export default function CopyableFilmTitle({
  title,
  className = "text-xl font-medium",
}: CopyableFilmTitleProps) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    const write = navigator.clipboard?.writeText(title);
    if (!write) {
      setCopied(false);
      return;
    }

    void write
      .then(() => {
        setCopied(true);
        window.setTimeout(() => {
          setCopied(false);
        }, 1400);
      })
      .catch(() => {
        setCopied(false);
      });
  }

  return (
    <>
      <button
        type="button"
        data-guide-click="title_copy"
        data-testid="copyable-film-title"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          handleCopy();
        }}
        className={`cursor-pointer text-left transition-opacity hover:opacity-60 ${className}`}
        title="Click to copy title"
        aria-label={`Copy ${title}`}
      >
        {title}
      </button>

      {copied && (
        <div
          role="status"
          className="fixed left-1/2 top-5 z-50 -translate-x-1/2 rounded-full bg-gray-900 px-4 py-2 text-sm font-medium text-white shadow-lg"
        >
          Title copied
        </div>
      )}
    </>
  );
}