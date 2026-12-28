import "server-only";

/**
 * Read a server env var without letting Next.js inline NEXT_PUBLIC_* values
 * into the compiled admin client. Prerender workers must see the same runtime
 * URL/key pair as request handlers.
 */
export function readServerEnv(name: string): string | undefined {
  const raw = process.env[name];
  if (!raw) {
    return undefined;
  }

  let value = raw.trim();
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1).trim();
  }

  return value || undefined;
}

export function describeServerSecret(value: string | undefined) {
  const key = value ?? "";
  let kind = "missing";
  if (key.startsWith("eyJ")) kind = "jwt";
  else if (key.startsWith("sb_secret_")) kind = "sb_secret";
  else if (key.startsWith("sb_publishable_")) kind = "sb_publishable";
  else if (key) kind = "other";

  return { kind, length: key.length };
}
