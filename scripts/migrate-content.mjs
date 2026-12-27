import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { createClient } from "@supabase/supabase-js";
import { convertMdxToMarkdown, parseReadTimeMinutes } from "../lib/mdx-converter.ts";

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return;
  }

  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) {
      continue;
    }
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) {
      continue;
    }
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function getContentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  return "application/octet-stream";
}

async function uploadPublicAsset(supabase, localRelativePath, targetFolder) {
  if (!localRelativePath || localRelativePath.startsWith("http")) {
    return localRelativePath || null;
  }

  const cleanRel = localRelativePath.replace(/^\/+/, "");
  const fullPath = path.resolve(process.cwd(), "public", cleanRel);
  if (!fs.existsSync(fullPath)) {
    return localRelativePath;
  }

  const fileName = path.basename(fullPath);
  const objectPath = `${targetFolder}/${fileName}`;
  const buffer = fs.readFileSync(fullPath);

  const { error } = await supabase.storage
    .from("blog-media")
    .upload(objectPath, buffer, {
      contentType: getContentType(fullPath),
      upsert: true,
    });

  if (error) {
    throw new Error(`Failed to upload ${cleanRel}: ${error.message}`);
  }

  const { data } = supabase.storage.from("blog-media").getPublicUrl(objectPath);
  return data.publicUrl;
}

const SEED_AUTHORS = [
  {
    key: "dillion",
    name: "Dillion Verma",
    position: "Software Engineer",
    avatar: "/authors/dillion.png",
  },
  {
    key: "arghya",
    name: "Arghya Das",
    position: "Design System Engineer",
    avatar: "/authors/arghya.png",
  },
];

async function upsertAuthor(supabase, seed) {
  const avatarUrl = await uploadPublicAsset(supabase, seed.avatar, "authors");

  const { data: existing, error: fetchError } = await supabase
    .from("authors")
    .select("id")
    .eq("name", seed.name)
    .maybeSingle();

  if (fetchError) {
    throw new Error(`Failed to query author ${seed.name}: ${fetchError.message}`);
  }

  if (existing) {
    const { error: updateError } = await supabase
      .from("authors")
      .update({
        position: seed.position,
        avatar_url: avatarUrl,
      })
      .eq("id", existing.id);

    if (updateError) {
      throw new Error(`Failed to update author ${seed.name}: ${updateError.message}`);
    }
    return existing.id;
  }

  const { data: inserted, error: insertError } = await supabase
    .from("authors")
    .insert({
      name: seed.name,
      position: seed.position,
      avatar_url: avatarUrl,
    })
    .select("id")
    .single();

  if (insertError || !inserted) {
    throw new Error(
      `Failed to insert author ${seed.name}: ${insertError?.message ?? "Unknown error"}`
    );
  }

  return inserted.id;
}

async function main() {
  loadEnvFile(path.resolve(process.cwd(), ".env.local"));
  loadEnvFile(path.resolve(process.cwd(), ".env"));

  const url = (
    process.env.SUPABASE_URL ??
    process.env.NEXT_PUBLIC_SUPABASE_URL ??
    ""
  ).trim();
  const key = (
    process.env.SUPABASE_SECRET_KEY ??
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    ""
  ).trim();

  if (!url || !key) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_SECRET_KEY.");
  }

  const supabase = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const authorMap = new Map();
  for (const seed of SEED_AUTHORS) {
    const id = await upsertAuthor(supabase, seed);
    authorMap.set(seed.key, id);
    console.log(`[AUTHOR] ${seed.name} -> ${id}`);
  }

  const contentDir = path.resolve(process.cwd(), "blog", "content");
  if (!fs.existsSync(contentDir)) {
    throw new Error("Directory blog/content does not exist.");
  }

  const mdxFiles = fs
    .readdirSync(contentDir)
    .filter((name) => name.endsWith(".mdx"))
    .sort();

  for (const fileName of mdxFiles) {
    const slug = fileName.replace(/\.mdx$/, "");
    const raw = fs.readFileSync(path.join(contentDir, fileName), "utf8");
    const parsed = matter(raw);
    const frontmatter = parsed.data;

    const markdown = convertMdxToMarkdown(parsed.content);
    const thumbnailUrl = await uploadPublicAsset(
      supabase,
      frontmatter.thumbnail,
      "thumbnails"
    );

    const authorKey =
      typeof frontmatter.author === "string"
        ? frontmatter.author.trim().toLowerCase()
        : "";
    const authorId = authorMap.get(authorKey) ?? null;

    const publishedAt = frontmatter.date
      ? new Date(String(frontmatter.date)).toISOString()
      : new Date().toISOString();

    const tags = Array.isArray(frontmatter.tags)
      ? frontmatter.tags.map((item) => String(item).trim()).filter(Boolean)
      : [];

    const readTime = parseReadTimeMinutes(frontmatter.readTime, markdown);

    const { error } = await supabase.from("posts").upsert(
      {
        slug,
        title: String(frontmatter.title ?? slug),
        description: String(frontmatter.description ?? ""),
        content_markdown: markdown,
        thumbnail_url: thumbnailUrl,
        status: "published",
        published_at: publishedAt,
        featured: Boolean(frontmatter.featured),
        tags,
        read_time: readTime,
        author_id: authorId,
      },
      { onConflict: "slug" }
    );

    if (error) {
      throw new Error(`Failed to upsert post ${slug}: ${error.message}`);
    }

    console.log(`[POST] ${slug} migrated`);
  }

  console.log(`Migration complete: ${mdxFiles.length} posts processed.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
