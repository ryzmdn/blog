import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { listAdminPosts } from "@/lib/admin/posts";
import { formatDate } from "@/lib/post-utils";
import { Button } from "@/components/ui/button";
import { PostRowActions } from "@/components/admin/post-row-actions";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const statusTabs = [
  { key: "all", label: "All" },
  { key: "published", label: "Published" },
  { key: "draft", label: "Draft" },
  { key: "scheduled", label: "Scheduled" },
];

export default async function AdminPostsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  await requireAdmin();
  const resolved = await searchParams;
  const activeStatus = resolved.status || "all";
  const query = resolved.q || "";

  const posts = await listAdminPosts({
    status: activeStatus === "all" ? undefined : activeStatus,
    query,
  });

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Posts</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Create, edit, and publish articles.
          </p>
        </div>
        <Button asChild size="sm">
          <Link href="/admin/posts/new">New post</Link>
        </Button>
      </header>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <nav aria-label="Filter by status" className="flex items-center gap-1">
          {statusTabs.map((tab) => {
            const href =
              tab.key === "all"
                ? query
                  ? `/admin/posts?q=${encodeURIComponent(query)}`
                  : "/admin/posts"
                : `/admin/posts?status=${tab.key}${
                    query ? `&q=${encodeURIComponent(query)}` : ""
                  }`;
            const isActive = activeStatus === tab.key;

            return (
              <Link
                key={tab.key}
                href={href}
                className={cn(
                  "px-3 py-1.5 rounded-md text-xs font-medium transition-colors",
                  isActive
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>

        <form action="/admin/posts" method="GET" className="flex gap-2">
          {activeStatus !== "all" ? (
            <input type="hidden" name="status" value={activeStatus} />
          ) : null}
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Search title or slug..."
            className="h-8 w-full sm:w-56 rounded-md border border-input bg-background px-3 text-xs text-foreground outline-none focus:border-ring"
          />
          <Button type="submit" variant="outline" size="sm" className="h-8">
            Search
          </Button>
        </form>
      </div>

      <div className="border border-border rounded-lg bg-card overflow-hidden">
        {posts.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-foreground">
              No matching posts
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Adjust your filters or create a new article.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border text-xs font-medium text-muted-foreground bg-muted/20">
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Author</th>
                  <th className="py-3 px-4 text-right">Views</th>
                  <th className="py-3 px-4">Updated</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {posts.map((post) => (
                  <tr
                    key={post.id}
                    className="hover:bg-muted/20 transition-colors"
                  >
                    <td className="py-3 px-4 max-w-xs">
                      <Link
                        href={`/admin/posts/${post.id}`}
                        className="font-medium text-foreground hover:underline block truncate"
                      >
                        {post.title}
                      </Link>
                      <span className="text-xs text-muted-foreground font-mono truncate block">
                        /{post.slug}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border border-border bg-muted/50 capitalize">
                        {post.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-muted-foreground">
                      {post.authorName ?? "Riz Notes"}
                    </td>
                    <td className="py-3 px-4 text-xs text-muted-foreground text-right tabular-nums">
                      {post.views.toLocaleString("en-US")}
                    </td>
                    <td className="py-3 px-4 text-xs text-muted-foreground whitespace-nowrap">
                      {formatDate(post.updatedAt)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <PostRowActions
                        id={post.id}
                        slug={post.slug}
                        status={post.status}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
