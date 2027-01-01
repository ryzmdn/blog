import { NextResponse } from "next/server";
import { AdminUnauthorizedError, requireAdminApi } from "@/lib/auth";
import { uploadMediaFile, type MediaFolder } from "@/lib/admin/storage";

const VALID_FOLDERS = new Set<MediaFolder>(["thumbnails", "content", "avatars"]);

export async function POST(request: Request) {
  try {
    await requireAdminApi();
  } catch (error) {
    if (error instanceof AdminUnauthorizedError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const folderRaw = String(formData.get("folder") ?? "content");
    const folder: MediaFolder = VALID_FOLDERS.has(folderRaw as MediaFolder)
      ? (folderRaw as MediaFolder)
      : "content";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "File is required." }, { status: 400 });
    }

    const uploaded = await uploadMediaFile(file, folder);
    return NextResponse.json(uploaded, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to upload file.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
