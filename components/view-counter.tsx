"use client";

import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  formatViewCount,
  markPostViewed,
  shouldCountView,
} from "@/lib/view-counter";

interface ViewCounterProps {
  postId: string;
  initialViews: number;
}

export function ViewCounter({ postId, initialViews }: ViewCounterProps) {
  const [views, setViews] = useState<number>(initialViews);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const storage = window.localStorage;
    if (!shouldCountView(postId, storage)) {
      return;
    }

    markPostViewed(postId, storage);

    let cancelled = false;

    async function recordView() {
      try {
        const supabase = createSupabaseBrowserClient();
        const { data, error } = await supabase.rpc("increment_view", {
          post_id: postId,
        });

        if (!cancelled && !error && typeof data === "number") {
          setViews(data);
        }
      } catch {}
    }

    void recordView();

    return () => {
      cancelled = true;
    };
  }, [postId]);

  return (
    <span className="text-muted-foreground tabular-nums">
      {formatViewCount(views)}
    </span>
  );
}
