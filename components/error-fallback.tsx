"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

interface ErrorFallbackProps {
  title: string;
  description: string;
  onRetry: () => void;
  showHomeLink?: boolean;
}

export function ErrorFallback({
  title,
  description,
  onRetry,
  showHomeLink = true,
}: ErrorFallbackProps) {
  return (
    <div className="min-h-[60vh] bg-background flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-md border border-border rounded-lg bg-card p-6 flex flex-col gap-5 text-center">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            {title}
          </h1>
          <p className="text-sm text-muted-foreground text-balance">
            {description}
          </p>
        </div>

        <div className="flex items-center justify-center gap-3">
          <Button type="button" size="sm" onClick={onRetry}>
            Try again
          </Button>
          {showHomeLink ? (
            <Button asChild variant="outline" size="sm">
              <Link href="/">Back to home</Link>
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
