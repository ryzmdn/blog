import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { SearchDialog } from "@/components/search-dialog";
import { siteConfig } from "@/lib/site";

export function SiteNav() {
  return (
    <header className="sticky top-0 z-20 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
      <div className="max-w-7xl mx-auto w-full flex h-14 items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-x-3">
          <div className="flex items-center space-x-2 font-medium text-lg tracking-tighter size-8 rounded-full overflow-hidden border border-border">
            <img
              src={siteConfig.author.avatarUrl}
              alt={siteConfig.author.name}
              className="size-8 object-cover"
            />
          </div>

          <div>
            <p className="text-sm font-medium leading-tight">
              {siteConfig.author.name}
            </p>
            <p className="text-xs text-muted-foreground leading-tight">
              {siteConfig.author.position}
            </p>
          </div>
        </Link>

        <div className="flex flex-1 w-full justify-end">
          <nav className="flex items-center gap-2">
            <SearchDialog />
            <ThemeToggle />
          </nav>
        </div>
      </div>
    </header>
  );
}
