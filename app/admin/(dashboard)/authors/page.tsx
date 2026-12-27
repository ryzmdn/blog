import { requireAdmin } from "@/lib/auth";
import { listAdminAuthors } from "@/lib/admin/authors";
import { AuthorsManager } from "@/components/admin/authors-manager";

export const dynamic = "force-dynamic";

export default async function AdminAuthorsPage() {
  await requireAdmin();
  const authors = await listAdminAuthors();

  return (
    <div className="flex flex-col gap-6">
      <header className="border-b border-border pb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Authors</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage writer profiles displayed on published articles.
        </p>
      </header>

      <AuthorsManager authors={authors} />
    </div>
  );
}
