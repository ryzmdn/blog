"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { Search } from "lucide-react";
import type { PostSummary } from "@/lib/post-utils";
import { formatDate } from "@/lib/post-utils";

export function SearchDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PostSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }

    const trimmed = query.trim();
    if (!trimmed) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const response = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (!response.ok) {
          setResults([]);
          return;
        }
        const data = (await response.json()) as { results?: PostSummary[] };
        setResults(data.results ?? []);
      } catch {
        if (!controller.signal.aborted) {
          setResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      return;
    }
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label="Search articles"
          className="inline-flex items-center gap-2 h-8 px-2.5 rounded-md border border-border bg-background text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <Search className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Search</span>
          <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono bg-muted rounded border border-border">
            ⌘K
          </kbd>
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-background/80 backdrop-blur-xs" />
        <Dialog.Content className="fixed left-1/2 top-24 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 rounded-lg border border-border bg-card shadow-lg overflow-hidden outline-none">
          <Dialog.Title className="sr-only">Search articles</Dialog.Title>

          <form
            onSubmit={handleSubmit}
            className="flex items-center border-b border-border px-4"
          >
            <Search className="w-4 h-4 text-muted-foreground shrink-0" />
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(e) => {
                const next = e.target.value;
                setQuery(next);
                if (!next.trim()) {
                  setResults([]);
                  setIsLoading(false);
                }
              }}
              placeholder="Search articles..."
              className="h-11 w-full bg-transparent px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
          </form>

          <div className="max-h-80 overflow-y-auto divide-y divide-border">
            {!query.trim() ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                Type keywords to search titles, descriptions, or tags.
              </div>
            ) : isLoading ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                Searching...
              </div>
            ) : results.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                No matching articles found.
              </div>
            ) : (
              results.map((post) => (
                <Link
                  key={post.id}
                  href={post.url}
                  onClick={() => setOpen(false)}
                  className="block px-4 py-3 hover:bg-muted/50 transition-colors"
                >
                  <p className="text-sm font-medium text-foreground line-clamp-1">
                    {post.title}
                  </p>
                  <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                    {post.description}
                  </p>
                  <span className="text-[11px] text-muted-foreground mt-1 block">
                    {formatDate(post.publishedAt)}
                  </span>
                </Link>
              ))
            )}
          </div>

          {query.trim() ? (
            <div className="border-t border-border px-4 py-2.5 bg-muted/20 flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">
                Press Enter for full results
              </span>
              <Link
                href={`/search?q=${encodeURIComponent(query.trim())}`}
                onClick={() => setOpen(false)}
                className="text-xs font-medium text-foreground hover:underline"
              >
                View all
              </Link>
            </div>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
