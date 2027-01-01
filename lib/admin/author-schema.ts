import { z } from "zod";
import type { AuthorLink } from "../supabase/types";

export const authorLinkSchema = z.object({
  label: z.string().trim().min(1, "Link label is required.").max(60),
  url: z
    .string()
    .trim()
    .refine(
      (value) =>
        value.startsWith("https://") ||
        value.startsWith("http://") ||
        value.startsWith("mailto:"),
      "Link URL must start with https://, http://, or mailto:."
    ),
});

export const authorFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(120),
  position: z.string().trim().min(1, "Position is required.").max(120),
  avatar_url: z.string().trim().nullable().optional(),
  bio: z.string().trim().max(2000).default(""),
  links: z.array(authorLinkSchema).max(10).default([]),
});

export type AuthorFormPayload = z.infer<typeof authorFormSchema>;

export interface PublicAuthorFallback {
  name: string;
  position: string;
  avatarUrl: string | null;
}

export interface AboutAuthorProfile extends PublicAuthorFallback {
  bio: string;
  links: AuthorLink[];
}

const DEFAULT_ABOUT_BIO =
  "Riz Notes is a personal space where I document notes, tutorials, and practical perspectives on modern web development, TypeScript, and building clean software.";

export function parseAuthorLinks(raw: unknown): AuthorLink[] {
  let candidate: unknown = raw;

  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) {
      return [];
    }
    try {
      candidate = JSON.parse(trimmed);
    } catch {
      return [];
    }
  }

  if (!Array.isArray(candidate)) {
    return [];
  }

  const parsed: AuthorLink[] = [];
  for (const item of candidate) {
    if (!item || typeof item !== "object") {
      continue;
    }
    const record = item as { label?: unknown; url?: unknown };
    const label = typeof record.label === "string" ? record.label.trim() : "";
    const url = typeof record.url === "string" ? record.url.trim() : "";
    if (!label && !url) {
      continue;
    }
    const valid = authorLinkSchema.safeParse({ label, url });
    if (valid.success) {
      parsed.push(valid.data);
    }
  }

  return parsed;
}

export function resolvePublicAuthor(
  author: PublicAuthorFallback | null | undefined
): PublicAuthorFallback {
  if (!author) {
    return {
      name: "Rizky Ramadhan",
      position: "Content Writer",
      avatarUrl: "/authors/rizky-ramadhan.png",
    };
  }
  return author;
}

export function resolveAboutProfile(
  author:
    | {
        name: string;
        position: string;
        avatar_url?: string | null;
        avatarUrl?: string | null;
        bio?: string | null;
        links?: unknown;
      }
    | null
    | undefined
): AboutAuthorProfile {
  if (!author) {
    return {
      name: "Rizky Ramadhan",
      position: "Content Writer",
      avatarUrl: "/authors/rizky-ramadhan.png",
      bio: DEFAULT_ABOUT_BIO,
      links: [],
    };
  }

  const bio = author.bio?.trim() || DEFAULT_ABOUT_BIO;
  const avatarUrl =
    author.avatarUrl ?? author.avatar_url ?? "/authors/rizky-ramadhan.png";

  return {
    name: author.name || "Rizky Ramadhan",
    position: author.position || "Content Writer",
    avatarUrl,
    bio,
    links: parseAuthorLinks(author.links),
  };
}

export function resolveOgAvatarUrl(
  avatarUrl: string | null | undefined,
  baseUrl: string | undefined
): string | undefined {
  const trimmed = avatarUrl?.trim();
  if (!trimmed) {
    return undefined;
  }
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  return `${baseUrl ?? ""}${trimmed}`;
}
