import type { Metadata } from "next";
import { Suspense } from "react";
import { BlogCard } from "@/components/blog-card";
import { BlogFilterBar } from "@/components/blog-filter-bar";
import { FlickeringGrid } from "@/components/ui/flickering-grid";
import {
  buildTagCounts,
  filterPosts,
  formatDate,
  listPublishedPosts,
  normalizeSortOption,
} from "@/lib/posts";
import { buildCanonicalUrl } from "@/lib/seo";
import { siteConfig } from "@/lib/site";

export const revalidate = 300;

export const metadata: Metadata = {
  alternates: {
    canonical: buildCanonicalUrl(siteConfig.url, "/"),
  },
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ tag?: string; sort?: string; featured?: string }>;
}) {
  const resolvedSearchParams = await searchParams;
  const sortedBlogs = await listPublishedPosts();
  const { tags: allTags, counts: tagCounts } = buildTagCounts(sortedBlogs);

  const selectedTag = resolvedSearchParams.tag || "All";
  const selectedSort = normalizeSortOption(resolvedSearchParams.sort);
  const featuredOnly = resolvedSearchParams.featured === "true";
  const featuredCount = sortedBlogs.filter((post) => post.featured).length;

  const filteredBlogs = filterPosts(sortedBlogs, {
    tag: selectedTag,
    featuredOnly,
    sort: selectedSort,
  });

  return (
    <div className="min-h-screen bg-background relative">
      <div className="absolute top-0 left-0 z-0 w-full h-[200px] [mask-image:linear-gradient(to_top,transparent_25%,black_95%)]">
        <FlickeringGrid
          className="absolute top-0 left-0 size-full"
          squareSize={4}
          gridGap={6}
          color="#6B7280"
          maxOpacity={0.2}
          flickerChance={0.05}
        />
      </div>
      <div className="p-6 border-b border-border flex flex-col gap-6 min-h-[250px] justify-center relative z-20">
        <div className="max-w-7xl mx-auto w-full">
          <div className="flex flex-col gap-2">
            <h1 className="font-medium text-4xl md:text-5xl tracking-tighter">
              Riz Notes
            </h1>
            <p className="text-muted-foreground text-sm md:text-base lg:text-lg">
              Latest notes and updates from Riz Notes.
            </p>
          </div>
        </div>
        {sortedBlogs.length > 0 && (
          <div className="max-w-7xl mx-auto w-full">
            <BlogFilterBar
              tags={allTags}
              tagCounts={tagCounts}
              selectedTag={selectedTag}
              selectedSort={selectedSort}
              featuredOnly={featuredOnly}
              featuredCount={featuredCount}
              totalCount={sortedBlogs.length}
              filteredCount={filteredBlogs.length}
            />
          </div>
        )}
      </div>

      <div className="max-w-7xl mx-auto w-full px-6 lg:px-0">
        <Suspense fallback={<div>Loading articles...</div>}>
          <div
            className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 relative overflow-hidden border-x border-border ${
              filteredBlogs.length < 4 ? "border-b" : "border-b-0"
            }`}
          >
            {filteredBlogs.length === 0 ? (
              <div className="col-span-full py-16 px-6 text-center">
                <p className="text-base font-medium text-foreground">
                  No matching articles
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Try selecting another topic or clearing your active filters.
                </p>
              </div>
            ) : (
              filteredBlogs.map((blog) => {
                const formattedDate = formatDate(blog.publishedAt);

                return (
                  <BlogCard
                    key={blog.url}
                    url={blog.url}
                    title={blog.title}
                    description={blog.description}
                    date={formattedDate}
                    thumbnail={blog.thumbnailUrl ?? undefined}
                    showRightBorder={filteredBlogs.length < 3}
                  />
                );
              })
            )}
          </div>
        </Suspense>
      </div>
    </div>
  );
}
