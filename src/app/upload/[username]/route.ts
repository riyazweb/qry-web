import { NextResponse } from "next/server";
import {
  MAX_VERCEL_BODY_BYTES,
  saveFileClipForBoard,
} from "@/lib/clipboard-store";
import { CORS_HEADERS, corsOptionsResponse } from "@/lib/cors";

export const dynamic = "force-dynamic";

export function OPTIONS() {
  return corsOptionsResponse();
}

export async function POST(
  request: Request,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "No file provided." },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    if (file.size > MAX_VERCEL_BODY_BYTES) {
      return NextResponse.json(
        { ok: false, error: "File exceeds 4.5 MB limit." },
        { status: 413, headers: CORS_HEADERS }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const saved = await saveFileClipForBoard({
      username,
      filename: file.name,
      mimeType: file.type || "application/octet-stream",
      buffer,
      temporary: true,
    });

    return NextResponse.json(
      {
        ok: true,
        id: saved.id,
        url: saved.url,
        downloadUrl: saved.downloadUrl,
        filename: saved.filename,
        mimeType: saved.mimeType,
        size: saved.size,
        uploadTime: saved.uploadTime,
        expiresIn: saved.expiresIn,
      },
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (error) {
    console.error("File upload error:", error);
    return NextResponse.json(
      { ok: false, error: "Upload failed." },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
