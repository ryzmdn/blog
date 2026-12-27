/* eslint-disable @next/next/no-img-element */
import React from "react";
import { cn } from "@/lib/utils";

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
            src="/riznotes-logo.png"
            alt="Riz Notes"
            className="w-8 h-8 rounded object-cover shrink-0"
          />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-foreground/90 truncate">
              Riz Notes
            </p>
            <p className="text-xs text-muted-foreground truncate">
              Personal tech notes &amp; blog
            </p>
          </div>
          <a
            href="#"
            className="text-xs text-primary hover:text-primary/80 font-medium"
            onClick={(e) => e.stopPropagation()}
          >
            Learn more
          </a>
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
          src="https://res.cloudinary.com/dhaonb1vn/image/upload/v1797389217/me_2_ysjief.jpg"
          alt="Riz Notes"
          className="w-full h-40 rounded-md object-cover"
        />
        <div className="flex flex-col gap-1">
          <h3 className="text-lg font-semibold tracking-tighter">
            Riz Notes
          </h3>
          <p className="text-sm text-muted-foreground">
            Riz Notes is a personal space for sharing web development
            tutorials, insights, and notes.
          </p>
        </div>
      </div>
    </div>
  );
}
