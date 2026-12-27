"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { MarkdownPreview } from "@/components/markdown/markdown-preview";
import { calculateReadTime } from "@/lib/post-utils";
import { slugifyTitle } from "@/lib/admin/post-schema";
import type { AdminAuthorOption } from "@/lib/admin/posts";
import type { PostRow, PostStatus } from "@/lib/supabase/types";
import {
  savePostAction,
  type PostFormState,
} from "@/app/admin/(dashboard)/posts/actions";

interface PostEditorFormProps {
  post?: PostRow | null;
  authors: AdminAuthorOption[];
}

function toLocalDatetimeValue(isoString: string | null | undefined): string {
  if (!isoString) {
    return "";
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function PostEditorForm({ post, authors }: PostEditorFormProps) {
  const isEditing = Boolean(post);
  const boundAction = savePostAction.bind(null, post?.id ?? null);
  const [state, formAction, isPending] = useActionState<PostFormState, FormData>(
    boundAction,
    { error: null, savedAt: null }
  );

  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(
    Boolean(post?.slug)
  );
  const [description, setDescription] = useState(post?.description ?? "");
  const [content, setContent] = useState(post?.content_markdown ?? "");
  const [thumbnailUrl, setThumbnailUrl] = useState(post?.thumbnail_url ?? "");
  const [status, setStatus] = useState<PostStatus>(post?.status ?? "draft");
  const [publishedAt, setPublishedAt] = useState(
    toLocalDatetimeValue(post?.published_at)
  );
  const [tags, setTags] = useState((post?.tags ?? []).join(", "));
  const [authorId, setAuthorId] = useState(post?.author_id ?? "");
  const [featured, setFeatured] = useState(post?.featured ?? false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploadingThumb, setIsUploadingThumb] = useState(false);
  const [isUploadingInline, setIsUploadingInline] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);
  const inlineInputRef = useRef<HTMLInputElement>(null);

  const estimatedReadTime = calculateReadTime(content);

  const handleTitleChange = (value: string) => {
    setTitle(value);
    if (!slugManuallyEdited) {
      setSlug(slugifyTitle(value));
    }
  };

  const uploadImage = async (
    file: File,
    folder: "thumbnails" | "content"
  ): Promise<string | null> => {
    setUploadError(null);
    const body = new FormData();
    body.append("file", file);
    body.append("folder", folder);

    const response = await fetch("/api/admin/upload", {
      method: "POST",
      body,
    });

    const data = (await response.json()) as { url?: string; error?: string };
    if (!response.ok || !data.url) {
      setUploadError(data.error ?? "Failed to upload image.");
      return null;
    }

    return data.url;
  };

  const handleThumbnailUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    setIsUploadingThumb(true);
    try {
      const url = await uploadImage(file, "thumbnails");
      if (url) {
        setThumbnailUrl(url);
      }
    } finally {
      setIsUploadingThumb(false);
    }
  };

  const handleInlineImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    setIsUploadingInline(true);
    try {
      const url = await uploadImage(file, "content");
      if (!url) {
        return;
      }

      const altText = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " ");
      const snippet = `![${altText}](${url})`;
      const textarea = textareaRef.current;

      if (!textarea) {
        setContent((prev) => (prev ? `${prev}\n\n${snippet}` : snippet));
        return;
      }

      const start = textarea.selectionStart ?? content.length;
      const end = textarea.selectionEnd ?? content.length;
      const next =
        content.slice(0, start) + snippet + content.slice(end);
      setContent(next);
    } finally {
      setIsUploadingInline(false);
    }
  };

  const displayedError = state.error || uploadError;

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-3">
            <Link
              href="/admin/posts"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Posts
            </Link>
            <span className="text-xs text-muted-foreground">/</span>
            <span className="text-xs text-foreground">
              {isEditing ? "Edit" : "New"}
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {isEditing ? "Edit post" : "New post"}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {post && post.status === "published" ? (
            <Link
              href={`/blog/${post.slug}`}
              target="_blank"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              View live
            </Link>
          ) : null}
          <Button type="submit" disabled={isPending} size="sm">
            {isPending
              ? "Saving..."
              : isEditing
                ? "Save changes"
                : "Create post"}
          </Button>
        </div>
      </header>

      {displayedError ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-sm text-destructive"
        >
          {displayedError}
        </div>
      ) : null}

      {!displayedError && state.savedAt ? (
        <div className="rounded-md border border-border bg-muted/40 px-4 py-2 text-xs text-muted-foreground">
          Changes saved and public cache revalidated.
        </div>
      ) : null}

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4 border border-border rounded-lg bg-card p-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="title" className="text-xs font-medium text-foreground">
            Title
          </label>
          <input
            id="title"
            name="title"
            type="text"
            required
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="Article title"
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-ring"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="slug" className="text-xs font-medium text-foreground">
            Slug
          </label>
          <input
            id="slug"
            name="slug"
            type="text"
            required
            value={slug}
            onChange={(e) => {
              setSlugManuallyEdited(true);
              setSlug(e.target.value);
            }}
            placeholder="article-slug"
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm font-mono text-foreground outline-none focus:border-ring"
          />
        </div>

        <div className="flex flex-col gap-1.5 md:col-span-2">
          <label
            htmlFor="description"
            className="text-xs font-medium text-foreground"
          >
            Description
          </label>
          <textarea
            id="description"
            name="description"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short summary for cards and SEO metadata"
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-ring resize-y"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="tags" className="text-xs font-medium text-foreground">
            Tags (comma separated)
          </label>
          <input
            id="tags"
            name="tags"
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="React, Next.js, TypeScript"
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-ring"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="author_id"
            className="text-xs font-medium text-foreground"
          >
            Author
          </label>
          <select
            id="author_id"
            name="author_id"
            value={authorId}
            onChange={(e) => setAuthorId(e.target.value)}
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-ring"
          >
            <option value="">Default (Riz Notes)</option>
            {authors.map((author) => (
              <option key={author.id} value={author.id}>
                {author.name} ({author.position})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="status"
            className="text-xs font-medium text-foreground"
          >
            Status
          </label>
          <select
            id="status"
            name="status"
            value={status}
            onChange={(e) => setStatus(e.target.value as PostStatus)}
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-ring"
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="scheduled">Scheduled</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="published_at"
            className="text-xs font-medium text-foreground"
          >
            Publish date & time
          </label>
          <input
            id="published_at"
            name="published_at"
            type="datetime-local"
            value={publishedAt}
            onChange={(e) => setPublishedAt(e.target.value)}
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-ring"
          />
        </div>

        <div className="flex flex-col gap-1.5 md:col-span-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="thumbnail_url"
              className="text-xs font-medium text-foreground"
            >
              Thumbnail URL
            </label>
            <div>
              <input
                ref={thumbInputRef}
                type="file"
                accept="image/*"
                onChange={handleThumbnailUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => thumbInputRef.current?.click()}
                disabled={isUploadingThumb}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                {isUploadingThumb ? "Uploading..." : "Upload thumbnail"}
              </button>
            </div>
          </div>
          <input
            id="thumbnail_url"
            name="thumbnail_url"
            type="text"
            value={thumbnailUrl}
            onChange={(e) => setThumbnailUrl(e.target.value)}
            placeholder="https://..."
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-ring"
          />
          {thumbnailUrl ? (
            <div className="mt-2">
              <img
                src={thumbnailUrl}
                alt="Thumbnail preview"
                className="h-32 w-56 object-cover rounded-md border border-border"
              />
            </div>
          ) : null}
        </div>

        <div className="flex items-center gap-2 md:col-span-2 pt-1">
          <input
            id="featured"
            name="featured"
            type="checkbox"
            checked={featured}
            onChange={(e) => setFeatured(e.target.checked)}
            className="h-4 w-4 rounded border-input accent-foreground"
          />
          <label htmlFor="featured" className="text-xs text-foreground">
            Feature this article
          </label>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="flex flex-col border border-border rounded-lg bg-card overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-muted/30">
            <span className="text-xs font-medium text-foreground">
              Markdown
            </span>
            <div className="flex items-center gap-4">
              <span className="text-xs text-muted-foreground tabular-nums">
                {estimatedReadTime} min read
              </span>
              <input
                ref={inlineInputRef}
                type="file"
                accept="image/*"
                onChange={handleInlineImageUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => inlineInputRef.current?.click()}
                disabled={isUploadingInline}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                {isUploadingInline ? "Uploading..." : "Insert image"}
              </button>
            </div>
          </div>

          <textarea
            ref={textareaRef}
            name="content_markdown"
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write your article in Markdown..."
            className="min-h-[520px] w-full bg-background p-4 text-sm font-mono leading-relaxed text-foreground outline-none resize-y"
          />
        </div>

        <div className="flex flex-col border border-border rounded-lg bg-card overflow-hidden">
          <div className="px-4 py-2.5 border-b border-border bg-muted/30">
            <span className="text-xs font-medium text-foreground">Preview</span>
          </div>
          <div className="min-h-[520px] max-h-[700px] overflow-y-auto p-5">
            <div className="prose dark:prose-invert max-w-none prose-headings:scroll-mt-8 prose-headings:font-semibold prose-a:no-underline prose-headings:tracking-tight">
              <MarkdownPreview content={content} />
            </div>
          </div>
        </div>
      </section>
    </form>
  );
}
