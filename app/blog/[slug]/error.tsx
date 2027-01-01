"use client";

import { ErrorFallback } from "@/components/error-fallback";

export default function BlogPostError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorFallback
      title="Unable to load article"
      description="This article could not be loaded right now. Try refreshing or return to all notes."
      onRetry={reset}
      showHomeLink={true}
    />
  );
}
