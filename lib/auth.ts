import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAdminEmail } from "@/lib/supabase/env";
import { isAllowedAdminEmail } from "@/lib/auth-utils";

export class AdminUnauthorizedError extends Error {
  constructor(message = "Unauthorized") {
    super(message);
    this.name = "AdminUnauthorizedError";
  }
}

export async function getAdminSessionUser(): Promise<User | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  if (!isAllowedAdminEmail(user.email, getAdminEmail())) {
    return null;
  }

  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await getAdminSessionUser();
  if (!user) {
    redirect("/admin/login");
  }
  return user;
}

export async function requireAdminApi(): Promise<User> {
  const user = await getAdminSessionUser();
  if (!user) {
    throw new AdminUnauthorizedError();
  }
  return user;
}
