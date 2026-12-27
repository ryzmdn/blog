import { cn } from "@/lib/utils";

interface AuthorCardAuthor {
  name: string;
  position: string;
  avatarUrl?: string | null;
  avatar?: string | null;
}

interface AuthorCardProps {
  author: AuthorCardAuthor;
  className?: string;
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function AuthorCard({ author, className }: AuthorCardProps) {
  const avatarSrc = author.avatarUrl ?? author.avatar ?? null;

  return (
    <div className={cn("flex items-start gap-2", className)}>
      {avatarSrc ? (
        <img
          src={avatarSrc}
          alt={author.name}
          className="rounded-full w-8 h-8 border border-border object-cover shrink-0"
        />
      ) : (
        <div
          aria-hidden="true"
          className="rounded-full w-8 h-8 border border-border bg-muted text-muted-foreground flex items-center justify-center text-xs font-medium shrink-0"
        >
          {getInitials(author.name) || "RN"}
        </div>
      )}
      <div className="flex-1">
        <h3 className="text-sm tracking-tight text-balance font-semibold">
          {author.name}
        </h3>
        <p className="text-xs text-muted-foreground text-balance">
          {author.position}
        </p>
      </div>
    </div>
  );
}
