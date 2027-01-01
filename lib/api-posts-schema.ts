import { z } from "zod";
import {
  parseTagsInput,
  postStatusValues,
  slugifyTitle,
} from "./admin/post-schema.ts";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}

const tagsSchema = z
  .union([z.array(z.string().trim().min(1)), z.string()])
  .transform((value) =>
    typeof value === "string" ? parseTagsInput(value) : value
  );

export const apiCreatePostSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required.").max(200),
    slug: z
      .string()
      .trim()
      .max(200)
      .regex(
        SLUG_REGEX,
        "Slug must contain only lowercase letters, numbers, and hyphens."
      )
      .optional(),
    description: z.string().trim().max(500).default(""),
    content_markdown: z.string().trim().min(1, "Content is required."),
    thumbnail_url: z.string().trim().nullable().optional(),
    status: z.enum(postStatusValues).default("draft"),
    published_at: z.string().trim().nullable().optional(),
    featured: z.boolean().default(false),
    tags: tagsSchema.default([]),
    author_id: z
      .string()
      .uuid("Invalid author_id UUID.")
      .nullable()
      .optional(),
  })
  .transform((data) => ({
    ...data,
    slug: data.slug || slugifyTitle(data.title),
  }))
  .superRefine((data, ctx) => {
    if (!data.slug || !SLUG_REGEX.test(data.slug)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["slug"],
        message: "A valid lowercase slug is required.",
      });
    }

    if (data.status === "scheduled") {
      if (!data.published_at) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["published_at"],
          message: "Scheduled posts require published_at.",
        });
        return;
      }
      if (Number.isNaN(new Date(data.published_at).getTime())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["published_at"],
          message: "Invalid published_at timestamp.",
        });
      }
    }
  });

export const apiUpdatePostSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    slug: z
      .string()
      .trim()
      .min(1)
      .max(200)
      .regex(
        SLUG_REGEX,
        "Slug must contain only lowercase letters, numbers, and hyphens."
      )
      .optional(),
    description: z.string().trim().max(500).optional(),
    content_markdown: z.string().trim().min(1).optional(),
    thumbnail_url: z.string().trim().nullable().optional(),
    status: z.enum(postStatusValues).optional(),
    published_at: z.string().trim().nullable().optional(),
    featured: z.boolean().optional(),
    tags: tagsSchema.optional(),
    author_id: z
      .string()
      .uuid("Invalid author_id UUID.")
      .nullable()
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "At least one field must be provided for update.",
      });
    }

    if (data.published_at) {
      if (Number.isNaN(new Date(data.published_at).getTime())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["published_at"],
          message: "Invalid published_at timestamp.",
        });
      }
    }
  });

export function parsePagination(searchParams: URLSearchParams): {
  limit: number;
  offset: number;
} {
  const rawLimit = Number.parseInt(searchParams.get("limit") ?? "20", 10);
  const rawOffset = Number.parseInt(searchParams.get("offset") ?? "0", 10);

  const limit = Number.isFinite(rawLimit)
    ? Math.min(100, Math.max(1, rawLimit))
    : 20;
  const offset = Number.isFinite(rawOffset) ? Math.max(0, rawOffset) : 0;

  return { limit, offset };
}
