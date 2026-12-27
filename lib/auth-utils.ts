import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export type LoginInput = z.infer<typeof loginSchema>;

export function isAllowedAdminEmail(
  email: string | null | undefined,
  adminEmail: string
): boolean {
  if (!email || !adminEmail) {
    return false;
  }
  return email.trim().toLowerCase() === adminEmail.trim().toLowerCase();
}

export function resolveAdminRouteDecision(params: {
  pathname: string;
  userEmail: string | null | undefined;
  adminEmail: string;
}): "allow" | "redirect-login" | "redirect-dashboard" | "reject-unauthorized" {
  const isLoginRoute = params.pathname === "/admin/login";
  const hasUser = Boolean(params.userEmail);
  const isAllowed = isAllowedAdminEmail(params.userEmail, params.adminEmail);

  if (isLoginRoute) {
    if (isAllowed) {
      return "redirect-dashboard";
    }
    return "allow";
  }

  if (!hasUser) {
    return "redirect-login";
  }

  if (!isAllowed) {
    return "reject-unauthorized";
  }

  return "allow";
}
