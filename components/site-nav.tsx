/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { SearchDialog } from "@/components/search-dialog";

export function SiteNav() {
  return (
    <header className="sticky top-0 z-20 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
      <div className="max-w-7xl mx-auto w-full flex h-14 items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-x-3">
          <div className="flex items-center space-x-2 font-medium text-lg tracking-tighter size-8 rounded-full overflow-hidden">
            <img
              src="https://res.cloudinary.com/dhaonb1vn/image/upload/v1797419749/IMG_20261216_181429_pbljlm.png"
              alt="Riz Notes"
              className="size-10 object-cover"
            />
          </div>

          <div>
            <p className="text-sm font-medium">Rizky Ramadhan</p>
            <p className="text-xs text-muted-foreground">Content Writer</p>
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
