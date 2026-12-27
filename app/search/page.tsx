import { Metadata } from "next";
import { BlogCard } from "@/components/blog-card";
import { Button } from "@/components/ui/button";
import { FlickeringGrid } from "@/components/ui/flickering-grid";
import {
  formatDate,
  normalizeSearchQuery,
  searchPosts,
} from "@/lib/posts";

export const metadata: Metadata = {
  title: "Search",
  description: "Search published articles on Riz Notes.",
};

export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const resolved = await searchParams;
  const query = normalizeSearchQuery(resolved.q ?? "");
  const results = query ? await searchPosts(query) : [];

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

      <div className="p-6 border-b border-border flex flex-col gap-6 min-h-[220px] justify-center relative z-10">
        <div className="max-w-7xl mx-auto w-full flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-medium text-3xl md:text-4xl tracking-tighter">
              Search
            </h1>
            <p className="text-muted-foreground text-sm md:text-base">
              {query
                ? `${results.length} result${results.length === 1 ? "" : "s"} for "${query}"`
                : "Find articles by title, description, or tag."}
            </p>
          </div>

          <form action="/search" method="GET" className="flex gap-2 max-w-lg">
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Search articles..."
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-ring"
            />
            <Button type="submit" size="sm" className="h-9 px-4">
              Search
            </Button>
          </form>
        </div>
      </div>

      <div className="max-w-7xl mx-auto w-full px-6 lg:px-0">
        <div
          className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 relative overflow-hidden border-x border-border ${
            results.length < 4 ? "border-b" : "border-b-0"
          }`}
        >
          {!query ? (
            <div className="col-span-full py-16 px-6 text-center">
              <p className="text-sm text-muted-foreground">
                Enter a keyword above to search published articles.
              </p>
            </div>
          ) : results.length === 0 ? (
            <div className="col-span-full py-16 px-6 text-center">
              <p className="text-base font-medium text-foreground">
                No matching articles
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Try another keyword or check your spelling.
              </p>
            </div>
          ) : (
            results.map((post) => (
              <BlogCard
                key={post.url}
                url={post.url}
                title={post.title}
                description={post.description}
                date={formatDate(post.publishedAt)}
                thumbnail={post.thumbnailUrl ?? undefined}
                showRightBorder={results.length < 3}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
