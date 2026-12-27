import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { getAdminSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await getAdminSessionUser();
  if (user) {
    redirect("/admin");
  }

  const resolvedSearchParams = await searchParams;
  const initialError =
    resolvedSearchParams.error === "unauthorized"
      ? "This account is not authorized to access the admin dashboard."
      : null;

  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-sm border border-border rounded-lg bg-card p-6 flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Riz Notes Admin
          </h1>
          <p className="text-sm text-muted-foreground">
            Sign in with your administrator credentials.
          </p>
        </div>

        <LoginForm initialError={initialError} />

        <div className="pt-2 border-t border-border">
          <Link
            href="/"
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Back to Riz Notes
          </Link>
        </div>
      </div>
    </main>
  );
}
