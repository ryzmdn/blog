import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type MediaFolder = "thumbnails" | "content" | "avatars";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

function sanitizeFilename(filename: string): string {
  const base = filename
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "-")
    .replace(/-+/g, "-");
  return base || "image.png";
}

export async function uploadMediaFile(
  file: File,
  folder: MediaFolder
): Promise<{ url: string; path: string }> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error(
      "Unsupported file type. Allowed formats: JPEG, PNG, WebP, GIF, AVIF."
    );
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error("File size exceeds the 5 MB limit.");
  }

  const supabase = createSupabaseAdminClient();
  const objectPath = `${folder}/${Date.now()}-${sanitizeFilename(file.name)}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error } = await supabase.storage
    .from("blog-media")
    .upload(objectPath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    throw new Error(`Upload failed: ${error.message}`);
  }

  const { data } = supabase.storage.from("blog-media").getPublicUrl(objectPath);
  return {
    url: data.publicUrl,
    path: objectPath,
  };
}
