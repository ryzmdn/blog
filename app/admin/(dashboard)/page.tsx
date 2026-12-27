import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getDashboardOverview } from "@/lib/admin/stats";
import { formatDate } from "@/lib/post-utils";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

function StatusLabel({ status }: { status: "draft" | "published" | "scheduled" }) {
  const styles = {
    published: "bg-foreground/10 text-foreground border-border",
    draft: "bg-muted text-muted-foreground border-border",
    scheduled: "bg-muted/60 text-foreground border-border",
  }[status];

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border capitalize ${styles}`}
    >
      {status}
    </span>
  );
}

export default async function AdminOverviewPage() {
  await requireAdmin();
  const { stats, recentPosts } = await getDashboardOverview();

  const metrics = [
    { label: "Published", value: stats.publishedCount },
    { label: "Drafts", value: stats.draftCount },
    { label: "Scheduled", value: stats.scheduledCount },
    { label: "Total Views", value: stats.totalViews.toLocaleString("en-US") },
  ];

  return (
    <div className="flex flex-col gap-8">
      <header className="flex items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Summary of {stats.totalPosts} articles on Riz Notes.
          </p>
        </div>
        <Button asChild size="sm">
          <Link href="/admin/posts/new">New post</Link>
        </Button>
      </header>

      <section
        aria-label="Statistics"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="border border-border rounded-lg bg-card p-5 flex flex-col gap-1"
          >
            <span className="text-xs font-medium text-muted-foreground">
              {metric.label}
            </span>
            <span className="text-2xl font-semibold tracking-tight tabular-nums">
              {metric.value}
            </span>
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-medium tracking-tight">Recent posts</h2>
          <Link
            href="/admin/posts"
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            View all
          </Link>
        </div>

        <div className="border border-border rounded-lg bg-card overflow-hidden">
          {recentPosts.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-foreground">
                No articles yet
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Create your first article to get started.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {recentPosts.map((post) => (
                <Link
                  key={post.id}
                  href={`/admin/posts/${post.id}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-3.5 hover:bg-muted/40 transition-colors"
                >
                  <div className="min-w-0 flex flex-col gap-0.5">
                    <span className="text-sm font-medium text-foreground truncate">
                      {post.title}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {post.authorName ? `${post.authorName} · ` : ""}
                      Updated {formatDate(post.updatedAt)}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {post.views.toLocaleString("en-US")} views
                    </span>
                    <StatusLabel status={post.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
