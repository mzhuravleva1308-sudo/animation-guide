import {
  summarizeProductionBuildEnv,
  validateProductionBuildEnv,
} from "../lib/env/validate-production-build-env.mjs";

function normalizeEnvValue(value) {
  let key = value?.trim() ?? "";
  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1).trim();
  }
  return key;
}

function keyKind(value) {
  const key = normalizeEnvValue(value);
  if (!key) return "missing";
  if (key.startsWith("eyJ")) return "jwt";
  if (key.startsWith("sb_secret_")) return "sb_secret";
  if (key.startsWith("sb_publishable_")) return "sb_publishable";
  return "other";
}

async function probeSupabaseKey(label, url, key) {
  if (!url || !key) {
    console.log(`[build] ${label} probe skipped: missing url or key`);
    return;
  }

  try {
    const response = await fetch(
      `${url.replace(/\/$/, "")}/rest/v1/films?select=id&limit=1`,
      {
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
        },
      }
    );
    const body = await response.text();
    console.log(
      `[build] ${label} probe:`,
      JSON.stringify({
        status: response.status,
        invalidApiKey: /invalid api key/i.test(body),
      })
    );
  } catch (error) {
    console.log(
      `[build] ${label} probe failed:`,
      error instanceof Error ? error.message : String(error)
    );
  }
}

validateProductionBuildEnv(process.env);

if (process.env.NODE_ENV === "production" && process.env.ALLOW_LOCAL_STACK_ENV !== "1") {
  const summary = summarizeProductionBuildEnv(process.env);
  console.log("[build] Production env summary:", JSON.stringify(summary, null, 2));
  console.log(
    "[build] Key kinds:",
    JSON.stringify({
      anon: keyKind(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
      serviceRole: keyKind(process.env.SUPABASE_SERVICE_ROLE_KEY),
      anonLen: normalizeEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY).length,
      serviceRoleLen: normalizeEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY)
        .length,
      quoted: {
        url: Boolean(
          process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().startsWith('"') ||
            process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().startsWith("'")
        ),
        anon: Boolean(
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim().startsWith('"') ||
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim().startsWith("'")
        ),
        serviceRole: Boolean(
          process.env.SUPABASE_SERVICE_ROLE_KEY?.trim().startsWith('"') ||
            process.env.SUPABASE_SERVICE_ROLE_KEY?.trim().startsWith("'")
        ),
      },
    })
  );

  const supabaseUrl = normalizeEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL);
  await probeSupabaseKey(
    "service_role",
    supabaseUrl,
    normalizeEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY)
  );
  await probeSupabaseKey(
    "anon",
    supabaseUrl,
    normalizeEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );
}
