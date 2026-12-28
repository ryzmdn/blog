import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/lib/site";

interface PromoContentProps {
  variant?: "desktop" | "mobile";
  className?: string;
}

export function PromoContent({
  variant = "desktop",
  className,
}: PromoContentProps) {
  if (variant === "mobile") {
    return (
      <div className={cn("border-t border-border bg-muted/20 p-3", className)}>
        <div className="flex items-center gap-3">
          <img
            src={siteConfig.author.avatarUrl}
            alt={siteConfig.author.name}
            className="w-8 h-8 rounded-full object-cover shrink-0 border border-border"
          />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-foreground/90 truncate">
              {siteConfig.name}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {siteConfig.author.name} · {siteConfig.author.position}
            </p>
          </div>
          <Link
            href="/"
            className="text-xs text-primary hover:text-primary/80 font-medium"
            onClick={(e) => e.stopPropagation()}
          >
            Read notes
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn("border border-border rounded-lg p-4 bg-card", className)}
    >
      <div className="flex flex-col gap-4">
        <img
          src={siteConfig.promoImage}
          alt={siteConfig.author.name}
          className="w-full h-40 rounded-md object-cover"
        />
        <div className="flex flex-col gap-1">
          <h3 className="text-lg font-semibold tracking-tighter">
            {siteConfig.name}
          </h3>
          <p className="text-sm text-muted-foreground">
            {siteConfig.description}
          </p>
        </div>
      </div>
    </div>
  );
}
