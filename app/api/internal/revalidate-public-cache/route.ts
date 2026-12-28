import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { PUBLIC_CONTENT_CACHE_TAG } from "@/lib/public-content-cache";

export const dynamic = "force-dynamic";

function isAuthorized(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");
  return Boolean(cronSecret) && authorization === `Bearer ${cronSecret}`;
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  revalidateTag(PUBLIC_CONTENT_CACHE_TAG, { expire: 0 });

  return NextResponse.json({
    revalidated: true,
    tag: PUBLIC_CONTENT_CACHE_TAG,
    at: new Date().toISOString(),
  });
}
