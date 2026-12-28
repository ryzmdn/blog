import { z } from "zod";

export const authorFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(120),
  position: z.string().trim().min(1, "Position is required.").max(120),
  avatar_url: z.string().trim().nullable().optional(),
});

export type AuthorFormPayload = z.infer<typeof authorFormSchema>;

export interface PublicAuthorFallback {
  name: string;
  position: string;
  avatarUrl: string | null;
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
