import { cn } from "@/lib/utils";
import type { PostStatus } from "@/lib/supabase/types";

const statusStyles: Record<PostStatus, string> = {
  published: "bg-foreground text-background border-foreground",
  draft: "bg-muted text-muted-foreground border-border",
  scheduled: "bg-muted/60 text-foreground border-border",
};

export function StatusBadge({
  status,
  className,
}: {
  status: PostStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border capitalize",
        statusStyles[status],
        className
      )}
    >
      {status}
    </span>
  );
}
