import { requireAdmin } from "@/lib/auth";
import { listAuthorOptions } from "@/lib/admin/posts";
import { PostEditorForm } from "@/components/admin/post-editor-form";

export const dynamic = "force-dynamic";

export default async function NewAdminPostPage() {
  await requireAdmin();
  const authors = await listAuthorOptions();

  return <PostEditorForm authors={authors} />;
}
