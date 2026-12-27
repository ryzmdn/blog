import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getAdminPostById, listAuthorOptions } from "@/lib/admin/posts";
import { PostEditorForm } from "@/components/admin/post-editor-form";

export const dynamic = "force-dynamic";

export default async function EditAdminPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;

  const [post, authors] = await Promise.all([
    getAdminPostById(id),
    listAuthorOptions(),
  ]);

  if (!post) {
    notFound();
  }

  return <PostEditorForm post={post} authors={authors} />;
}
