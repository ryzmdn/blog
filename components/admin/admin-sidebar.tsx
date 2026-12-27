"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { signOutAction } from "@/app/admin/login/actions";

const navItems = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/posts", label: "Posts", exact: false },
  { href: "/admin/authors", label: "Authors", exact: false },
];

export function AdminSidebar({ adminEmail }: { adminEmail: string }) {
  const pathname = usePathname();

  const isActive = (href: string, exact: boolean) => {
    if (exact) {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <aside className="w-full md:w-56 shrink-0 border-b md:border-b-0 md:border-r border-border bg-card flex flex-col justify-between">
      <div className="p-4 md:p-5 flex flex-col gap-6">
        <div className="flex items-center justify-between md:block">
          <Link
            href="/admin"
            className="text-sm font-semibold tracking-tight text-foreground"
          >
            Riz Notes
          </Link>
          <p className="text-xs text-muted-foreground hidden md:block mt-0.5 truncate">
            {adminEmail}
          </p>
        </div>

        <nav
          aria-label="Admin navigation"
          className="flex md:flex-col gap-1 overflow-x-auto"
        >
          {navItems.map((item) => {
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "px-3 py-1.5 rounded-md text-sm transition-colors whitespace-nowrap",
                  active
                    ? "bg-muted text-foreground font-medium"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="hidden md:flex flex-col gap-2 p-5 border-t border-border">
        <Link
          href="/"
          className="text-xs text-muted-foreground hover:text-foreground transition-colors px-1 py-1"
        >
          View public site
        </Link>
        <form action={signOutAction}>
          <button
            type="submit"
            className="w-full text-left text-xs text-muted-foreground hover:text-foreground transition-colors px-1 py-1 cursor-pointer"
          >
            Sign out
          </button>
        </form>
      </div>
    </aside>
  );
}
