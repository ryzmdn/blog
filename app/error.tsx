"use client";

import { ErrorFallback } from "@/components/error-fallback";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorFallback
      title="Something went wrong"
      description="We could not load this page right now. Please try again in a moment."
      onRetry={reset}
      showHomeLink={true}
    />
  );
}
