"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { loadActingCatalogState } from "@/lib/auth/resolve-auth-profile";

type ViewAsState = {
  label: string;
  email: string | null;
};

/**
 * Admin view-as chrome. Loaded on the client so the root layout stays
 * independent of cookies and public HTML can be cached.
 */
export default function ViewAsBanner() {
  const [viewAs, setViewAs] = useState<ViewAsState | null>(null);

  useEffect(() => {
    let cancelled = false;

    void loadActingCatalogState().then((state) => {
      if (cancelled || !state?.viewAs) {
        return;
      }

      const label =
        state.profile?.profileName?.trim() ||
        state.viewAs.email ||
        state.viewAs.userId;
      setViewAs({
        label,
        email: state.profile?.profileName ? state.viewAs.email : null,
      });
    });

    return () => {
      cancelled = true;
    };
  }, []);

  if (!viewAs) {
    return null;
  }

  return (
    <div className="sticky top-0 z-50 border-b border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-950">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
        <p>
          Viewing as <span className="font-medium">{viewAs.label}</span>
          {viewAs.email ? (
            <span className="text-amber-800"> ({viewAs.email})</span>
          ) : null}
          . Admin session is still active.
        </p>
        <div className="flex items-center gap-3">
          <Link href="/admin/users" className="underline hover:no-underline">
            Users
          </Link>
          <form action="/api/admin/view-as/clear" method="post">
            <input type="hidden" name="next" value="/" />
            <button
              type="submit"
              className="rounded border border-amber-400 bg-white px-2.5 py-1 text-xs font-medium hover:bg-amber-100"
            >
              Exit view as
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
