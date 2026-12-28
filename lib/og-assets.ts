import { readFile } from "node:fs/promises";
import path from "node:path";

export interface LocalOgAssets {
  clashDisplay: ArrayBuffer;
  cabinetGrotesk: ArrayBuffer;
  logoDataUri: string;
  authorAvatarDataUri?: string;
}

function toArrayBuffer(buffer: Buffer): ArrayBuffer {
  const copy = new Uint8Array(buffer.byteLength);
  copy.set(buffer);
  return copy.buffer;
}

function detectImageMime(filePathOrUrl: string): string {
  const lower = filePathOrUrl.toLowerCase();
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
    return "image/jpeg";
  }
  if (lower.endsWith(".webp")) {
    return "image/webp";
  }
  return "image/png";
}

function bufferToDataUri(buffer: Buffer, mimeType: string): string {
  return `data:${mimeType};base64,${buffer.toString("base64")}`;
}

async function resolveAvatarDataUri(
  avatarUrl?: string | null
): Promise<string | undefined> {
  const trimmed = avatarUrl?.trim();
  if (!trimmed) {
    return undefined;
  }

  try {
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      const response = await fetch(trimmed);
      if (!response.ok) {
        return undefined;
      }
      const arrayBuffer = await response.arrayBuffer();
      const mimeType =
        response.headers.get("content-type")?.split(";")[0]?.trim() ||
        detectImageMime(trimmed);
      return bufferToDataUri(Buffer.from(arrayBuffer), mimeType);
    }

    const relativePath = trimmed.replace(/^\/+/, "");
    const localPath = path.join(process.cwd(), "public", relativePath);
    const buffer = await readFile(localPath);
    return bufferToDataUri(buffer, detectImageMime(localPath));
  } catch {
    return undefined;
  }
}

export async function loadLocalOgAssets(
  authorAvatarUrl?: string | null
): Promise<LocalOgAssets | null> {
  try {
    const publicDir = path.join(process.cwd(), "public");
    const [clashBuf, cabinetBuf, logoBuf, authorAvatarDataUri] =
      await Promise.all([
        readFile(path.join(publicDir, "fonts", "ClashDisplay-Semibold.ttf")),
        readFile(path.join(publicDir, "fonts", "CabinetGrotesk-Medium.ttf")),
        readFile(path.join(publicDir, "riznotes-logo.png")),
        resolveAvatarDataUri(authorAvatarUrl),
      ]);

    return {
      clashDisplay: toArrayBuffer(clashBuf),
      cabinetGrotesk: toArrayBuffer(cabinetBuf),
      logoDataUri: bufferToDataUri(logoBuf, "image/png"),
      authorAvatarDataUri,
    };
  } catch {
    return null;
  }
}
