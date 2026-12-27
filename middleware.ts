import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getAdminEmail, getSupabasePublicEnv } from "@/lib/supabase/env";
import { resolveAdminRouteDecision } from "@/lib/auth-utils";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request,
  });

  const { url, anonKey } = getSupabasePublicEnv();
  const adminEmail = getAdminEmail();

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const decision = resolveAdminRouteDecision({
    pathname: request.nextUrl.pathname,
    userEmail: user?.email,
    adminEmail,
  });

  if (decision === "redirect-dashboard") {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  if (decision === "redirect-login") {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  if (decision === "reject-unauthorized") {
    await supabase.auth.signOut();
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("error", "unauthorized");
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*"],
};
