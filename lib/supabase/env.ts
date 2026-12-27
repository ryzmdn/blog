export function getFirstAvailableEnv(names: string[]): string {
  for (const name of names) {
    const value = process.env[name]?.trim();
    if (value) {
      return value;
    }
  }
  throw new Error(
    `Missing required environment variable. Expected one of: ${names.join(", ")}`
  );
}

export function getRequiredEnv(name: string): string {
  return getFirstAvailableEnv([name]);
}

export function getSupabasePublicEnv() {
  return {
    url: getFirstAvailableEnv(["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_URL"]),
    anonKey: getFirstAvailableEnv([
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      "SUPABASE_PUBLISHABLE_KEY",
      "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    ]),
  };
}

export function getSupabaseServiceRoleKey(): string {
  return getFirstAvailableEnv([
    "SUPABASE_SECRET_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
  ]);
}

export function getSupabaseJwksUrl(): string | null {
  return process.env.SUPABASE_JWKS_URL?.trim() || null;
}

export function getAdminEmail(): string {
  return getRequiredEnv("ADMIN_EMAIL").toLowerCase();
}
