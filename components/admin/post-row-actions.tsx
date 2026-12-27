"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  deletePostAction,
  publishPostNowAction,
} from "@/app/admin/(dashboard)/posts/actions";
import type { PostStatus } from "@/lib/supabase/types";

interface PostRowActionsProps {
  id: string;
  slug: string;
  status: PostStatus;
}

export function PostRowActions({ id, slug, status }: PostRowActionsProps) {
  const router = useRouter();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handlePublishNow = () => {
    startTransition(async () => {
      await publishPostNowAction(id, slug);
      router.refresh();
    });
  };

  const handleDelete = () => {
    startTransition(async () => {
      const result = await deletePostAction(id, slug);
      if (!result.error) {
        setConfirmingDelete(false);
        router.refresh();
      }
    });
  };

  return (
    <div className="flex items-center justify-end gap-3 text-xs">
      <Link
        href={`/admin/posts/${id}`}
        className="text-muted-foreground hover:text-foreground transition-colors"
      >
        Edit
      </Link>

      {status !== "published" ? (
        <button
          type="button"
          onClick={handlePublishNow}
          disabled={isPending}
          className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer disabled:opacity-50"
        >
          Publish now
        </button>
      ) : null}

      {confirmingDelete ? (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDelete}
            disabled={isPending}
            className="text-destructive hover:underline cursor-pointer disabled:opacity-50"
          >
            Confirm
          </button>
          <button
            type="button"
            onClick={() => setConfirmingDelete(false)}
            disabled={isPending}
            className="text-muted-foreground hover:text-foreground cursor-pointer"
          >
            Cancel
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirmingDelete(true)}
          disabled={isPending}
          className="text-muted-foreground hover:text-destructive transition-colors cursor-pointer disabled:opacity-50"
        >
          Delete
        </button>
      )}
    </div>
  );
}
