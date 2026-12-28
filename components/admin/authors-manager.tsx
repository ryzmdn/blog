"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { AuthorCard } from "@/components/author-card";
import { parseAuthorLinks } from "@/lib/admin/author-schema";
import type { AdminAuthorItem } from "@/lib/admin/authors";
import type { AuthorLink } from "@/lib/supabase/types";
import {
  deleteAuthorAction,
  saveAuthorAction,
  type AuthorActionState,
} from "@/app/admin/(dashboard)/authors/actions";

interface AuthorsManagerProps {
  authors: AdminAuthorItem[];
}

export function AuthorsManager({ authors }: AuthorsManagerProps) {
  const router = useRouter();
  const [editingAuthor, setEditingAuthor] = useState<AdminAuthorItem | null>(
    null
  );
  const [name, setName] = useState("");
  const [position, setPosition] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bio, setBio] = useState("");
  const [links, setLinks] = useState<AuthorLink[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isDeleting, startDeleteTransition] = useTransition();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [state, formAction, isSaving] = useActionState<
    AuthorActionState,
    FormData
  >(
    async (prevState, formData) => {
      const result = await saveAuthorAction(
        editingAuthor?.id ?? null,
        prevState,
        formData
      );
      if (result.savedAt && !result.error) {
        setEditingAuthor(null);
        setName("");
        setPosition("");
        setAvatarUrl("");
        setBio("");
        setLinks([]);
        router.refresh();
      }
      return result;
    },
    { error: null, savedAt: null }
  );

  const startEdit = (author: AdminAuthorItem) => {
    setEditingAuthor(author);
    setName(author.name);
    setPosition(author.position);
    setAvatarUrl(author.avatar_url ?? "");
    setBio(author.bio ?? "");
    setLinks(parseAuthorLinks(author.links));
    setUploadError(null);
  };

  const cancelEdit = () => {
    setEditingAuthor(null);
    setName("");
    setPosition("");
    setAvatarUrl("");
    setBio("");
    setLinks([]);
    setUploadError(null);
  };

  const addLinkRow = () => {
    setLinks((prev) => [...prev, { label: "", url: "" }]);
  };

  const updateLinkRow = (
    index: number,
    field: keyof AuthorLink,
    value: string
  ) => {
    setLinks((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      )
    );
  };

  const removeLinkRow = (index: number) => {
    setLinks((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleAvatarUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    setUploadError(null);
    setIsUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("folder", "avatars");

      const response = await fetch("/api/admin/upload", {
        method: "POST",
        body,
      });

      const data = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !data.url) {
        setUploadError(data.error ?? "Failed to upload avatar.");
        return;
      }

      setAvatarUrl(data.url);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = (id: string) => {
    startDeleteTransition(async () => {
      const result = await deleteAuthorAction(id);
      if (!result.error) {
        if (editingAuthor?.id === id) {
          cancelEdit();
        }
        setConfirmDeleteId(null);
        router.refresh();
      }
    });
  };

  const displayedError = state.error || uploadError;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <section className="lg:col-span-5">
        <form
          action={formAction}
          className="border border-border rounded-lg bg-card p-5 flex flex-col gap-4"
        >
          <input type="hidden" name="links" value={JSON.stringify(links)} />

          <div className="flex items-center justify-between">
            <h2 className="text-base font-medium tracking-tight">
              {editingAuthor ? "Edit author" : "Add author"}
            </h2>
            {editingAuthor ? (
              <button
                type="button"
                onClick={cancelEdit}
                className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Cancel
              </button>
            ) : null}
          </div>

          {displayedError ? (
            <div
              role="alert"
              className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {displayedError}
            </div>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="name" className="text-xs font-medium text-foreground">
              Name
            </label>
            <input
              id="name"
              name="name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Author name"
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-ring"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="position"
              className="text-xs font-medium text-foreground"
            >
              Role / Position
            </label>
            <input
              id="position"
              name="position"
              type="text"
              required
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              placeholder="Content Writer"
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-ring"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="avatar_url"
                className="text-xs font-medium text-foreground"
              >
                Avatar URL
              </label>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  {isUploading ? "Uploading..." : "Upload avatar"}
                </button>
              </div>
            </div>
            <input
              id="avatar_url"
              name="avatar_url"
              type="text"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://... (optional)"
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-ring"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="bio" className="text-xs font-medium text-foreground">
              Bio
            </label>
            <textarea
              id="bio"
              name="bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Short bio shown on the About page"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-ring resize-y"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-foreground">Links</span>
              <button
                type="button"
                onClick={addLinkRow}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                Add link
              </button>
            </div>
            {links.length > 0 ? (
              <div className="flex flex-col gap-2">
                {links.map((item, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) =>
                        updateLinkRow(index, "label", e.target.value)
                      }
                      placeholder="GitHub"
                      className="h-8 w-28 shrink-0 rounded-md border border-input bg-background px-2.5 text-xs text-foreground outline-none focus:border-ring"
                    />
                    <input
                      type="url"
                      value={item.url}
                      onChange={(e) =>
                        updateLinkRow(index, "url", e.target.value)
                      }
                      placeholder="https://..."
                      className="h-8 flex-1 min-w-0 rounded-md border border-input bg-background px-2.5 text-xs text-foreground outline-none focus:border-ring"
                    />
                    <button
                      type="button"
                      onClick={() => removeLinkRow(index)}
                      className="text-xs text-muted-foreground hover:text-destructive transition-colors cursor-pointer shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                No links added yet.
              </p>
            )}
          </div>

          <div className="pt-2 border-t border-border flex items-center justify-between gap-4">
            <AuthorCard
              author={{
                name: name || "Preview Name",
                position: position || "Content Writer",
                avatarUrl: avatarUrl || null,
              }}
            />
            <Button type="submit" size="sm" disabled={isSaving}>
              {isSaving
                ? "Saving..."
                : editingAuthor
                  ? "Update"
                  : "Create"}
            </Button>
          </div>
        </form>
      </section>

      <section className="lg:col-span-7">
        <div className="border border-border rounded-lg bg-card overflow-hidden">
          {authors.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-foreground">
                No authors yet
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Add an author using the form to assign them to articles.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {authors.map((author) => (
                <div
                  key={author.id}
                  className="flex items-center justify-between gap-4 px-5 py-4"
                >
                  <div className="min-w-0 flex items-center gap-4">
                    <AuthorCard
                      author={{
                        name: author.name,
                        position: author.position,
                        avatarUrl: author.avatar_url,
                      }}
                    />
                  </div>

                  <div className="flex items-center gap-4 shrink-0 text-xs">
                    <span className="text-muted-foreground tabular-nums">
                      {author.postCount} posts
                    </span>
                    <button
                      type="button"
                      onClick={() => startEdit(author)}
                      className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    >
                      Edit
                    </button>
                    {confirmDeleteId === author.id ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleDelete(author.id)}
                          disabled={isDeleting}
                          className="text-destructive hover:underline cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(author.id)}
                        className="text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
