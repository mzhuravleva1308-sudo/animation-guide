import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  describeServerSecret,
  readServerEnv,
} from "@/lib/supabase/read-server-env";

let adminClient: SupabaseClient | null = null;

export function getAdminSupabase() {
  if (adminClient) {
    return adminClient;
  }

  const supabaseUrl = readServerEnv("NEXT_PUBLIC_SUPABASE_URL");
  const serviceRoleKey = readServerEnv("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY"
    );
  }

  if (process.env.NEXT_PHASE === "phase-production-build") {
    let host = "(invalid-url)";
    try {
      host = new URL(supabaseUrl).host;
    } catch {
      // Keep the placeholder host in the safe diagnostic.
    }
    console.log(
      "[admin] build client",
      JSON.stringify({
        host,
        serviceRole: describeServerSecret(serviceRoleKey),
        phase: process.env.NEXT_PHASE ?? null,
      })
    );
  }

  adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  return adminClient;
}
