"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Check, ChevronDown } from "lucide-react";
import type { PostSortOption } from "@/lib/post-utils";
import { cn } from "@/lib/utils";

interface BlogFilterBarProps {
  tags: string[];
  tagCounts: Record<string, number>;
  selectedTag: string;
  selectedSort: PostSortOption;
  featuredOnly: boolean;
  featuredCount: number;
  totalCount: number;
  filteredCount: number;
}

const SORT_OPTIONS: { value: PostSortOption; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "most-viewed", label: "Most viewed" },
  { value: "quickest", label: "Quickest read" },
];

export function BlogFilterBar({
  tags,
  tagCounts,
  selectedTag,
  selectedSort,
  featuredOnly,
  featuredCount,
  totalCount,
  filteredCount,
}: BlogFilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement>(null);

  const [openMenu, setOpenMenu] = useState<"topic" | "sort" | null>(null);
  const [topicQuery, setTopicQuery] = useState("");

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpenMenu(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenMenu(null);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const visibleTags = useMemo(() => {
    const normalized = topicQuery.trim().toLowerCase();
    if (!normalized) {
      return tags;
    }
    return tags.filter((tag) => tag.toLowerCase().includes(normalized));
  }, [tags, topicQuery]);

  const navigateWithParams = (next: {
    tag?: string;
    sort?: PostSortOption;
    featured?: boolean;
  }) => {
    const nextTag = next.tag ?? selectedTag;
    const nextSort = next.sort ?? selectedSort;
    const nextFeatured = next.featured ?? featuredOnly;

    const params = new URLSearchParams();
    if (nextTag && nextTag !== "All") {
      params.set("tag", nextTag);
    }
    if (nextSort !== "newest") {
      params.set("sort", nextSort);
    }
    if (nextFeatured) {
      params.set("featured", "true");
    }

    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  const hasActiveFilters =
    selectedTag !== "All" || selectedSort !== "newest" || featuredOnly;

  const activeSortLabel =
    SORT_OPTIONS.find((item) => item.value === selectedSort)?.label ?? "Newest";

  return (
    <div
      ref={containerRef}
      className="flex flex-wrap items-center justify-between gap-3"
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <button
            type="button"
            aria-expanded={openMenu === "topic"}
            aria-haspopup="listbox"
            onClick={() => {
              setTopicQuery("");
              setOpenMenu((prev) => (prev === "topic" ? null : "topic"));
            }}
            className={cn(
              "inline-flex items-center gap-2 h-9 px-3 rounded-lg border text-sm transition-colors cursor-pointer",
              selectedTag !== "All"
                ? "border-foreground/30 bg-muted text-foreground font-medium"
                : "border-border bg-background text-foreground hover:bg-muted/60"
            )}
          >
            <span className="text-muted-foreground">Topic:</span>
            <span>{selectedTag}</span>
            <span className="text-xs text-muted-foreground tabular-nums">
              ({tagCounts[selectedTag] ?? 0})
            </span>
            <ChevronDown
              className={cn(
                "w-3.5 h-3.5 text-muted-foreground transition-transform",
                openMenu === "topic" && "rotate-180"
              )}
            />
          </button>

          {openMenu === "topic" ? (
            <div
              role="listbox"
              aria-label="Filter by topic"
              className="absolute left-0 top-full mt-1.5 z-30 w-60 rounded-lg border border-border bg-popover text-popover-foreground shadow-lg overflow-hidden"
            >
              {tags.length > 6 ? (
                <div className="p-2 border-b border-border">
                  <input
                    type="search"
                    value={topicQuery}
                    onChange={(e) => setTopicQuery(e.target.value)}
                    placeholder="Filter topics..."
                    autoFocus
                    className="h-8 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground outline-none focus:border-ring"
                  />
                </div>
              ) : null}

              <div className="max-h-60 overflow-y-auto p-1">
                {visibleTags.length === 0 ? (
                  <p className="px-3 py-4 text-center text-xs text-muted-foreground">
                    No matching topics
                  </p>
                ) : (
                  visibleTags.map((tag) => {
                    const isSelected = tag === selectedTag;
                    return (
                      <button
                        key={tag}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setOpenMenu(null);
                          navigateWithParams({ tag });
                        }}
                        className={cn(
                          "w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer",
                          isSelected
                            ? "bg-muted text-foreground font-medium"
                            : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                        )}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <Check
                            className={cn(
                              "w-3.5 h-3.5 shrink-0",
                              isSelected ? "opacity-100" : "opacity-0"
                            )}
                          />
                          <span className="truncate">{tag}</span>
                        </span>
                        <span className="text-[11px] tabular-nums shrink-0">
                          {tagCounts[tag] ?? 0}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          ) : null}
        </div>

        <div className="relative">
          <button
            type="button"
            aria-expanded={openMenu === "sort"}
            aria-haspopup="listbox"
            onClick={() =>
              setOpenMenu((prev) => (prev === "sort" ? null : "sort"))
            }
            className={cn(
              "inline-flex items-center gap-2 h-9 px-3 rounded-lg border text-sm transition-colors cursor-pointer",
              selectedSort !== "newest"
                ? "border-foreground/30 bg-muted text-foreground font-medium"
                : "border-border bg-background text-foreground hover:bg-muted/60"
            )}
          >
            <span className="text-muted-foreground">Sort:</span>
            <span>{activeSortLabel}</span>
            <ChevronDown
              className={cn(
                "w-3.5 h-3.5 text-muted-foreground transition-transform",
                openMenu === "sort" && "rotate-180"
              )}
            />
          </button>

          {openMenu === "sort" ? (
            <div
              role="listbox"
              aria-label="Sort articles"
              className="absolute left-0 top-full mt-1.5 z-30 w-44 rounded-lg border border-border bg-popover text-popover-foreground shadow-lg p-1"
            >
              {SORT_OPTIONS.map((option) => {
                const isSelected = option.value === selectedSort;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      setOpenMenu(null);
                      navigateWithParams({ sort: option.value });
                    }}
                    className={cn(
                      "w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer",
                      isSelected
                        ? "bg-muted text-foreground font-medium"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                    )}
                  >
                    <Check
                      className={cn(
                        "w-3.5 h-3.5 shrink-0",
                        isSelected ? "opacity-100" : "opacity-0"
                      )}
                    />
                    <span>{option.label}</span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        {featuredCount > 0 ? (
          <button
            type="button"
            aria-pressed={featuredOnly}
            onClick={() => navigateWithParams({ featured: !featuredOnly })}
            className={cn(
              "inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border text-sm transition-colors cursor-pointer",
              featuredOnly
                ? "border-foreground bg-foreground text-background font-medium"
                : "border-border bg-background text-muted-foreground hover:text-foreground hover:bg-muted/60"
            )}
          >
            <span>Featured</span>
            <span className="text-xs opacity-75 tabular-nums">
              ({featuredCount})
            </span>
          </button>
        ) : null}

        {hasActiveFilters ? (
          <button
            type="button"
            onClick={() => router.push(pathname)}
            className="h-9 px-2.5 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            Reset
          </button>
        ) : null}
      </div>

      <p className="text-xs text-muted-foreground tabular-nums">
        {filteredCount === totalCount
          ? `${totalCount} ${totalCount === 1 ? "note" : "notes"}`
          : `Showing ${filteredCount} of ${totalCount} notes`}
      </p>
    </div>
  );
}
