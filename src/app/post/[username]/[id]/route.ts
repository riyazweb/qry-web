import { NextResponse } from "next/server";
import {
  deleteClip,
  MAX_VERCEL_BODY_BYTES,
  saveFileClipForBoard,
  saveTextClip,
} from "@/lib/clipboard-store";
import { CORS_HEADERS, corsOptionsResponse } from "@/lib/cors";

export const dynamic = "force-dynamic";

export function OPTIONS() {
  return corsOptionsResponse();
}

export async function POST(
  request: Request,
  context: { params: Promise<{ username: string; id: string }> }
) {
  const { username, id } = await context.params;
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > MAX_VERCEL_BODY_BYTES) {
      return NextResponse.json(
        {
          ok: false,
          error: "Payload too large. Maximum size is 4.5 MB.",
        },
        { status: 413, headers: CORS_HEADERS }
      );
    }
  }

  const contentType = (request.headers.get("content-type") || "").toLowerCase();

  // Branch 1: multipart/form-data (Android file upload + optional text caption, or text-only FormData)
  if (contentType.includes("multipart/form-data")) {
    try {
      const formData = await request.formData();
      const fileEntry = formData.get("file");
      const rawText = formData.get("text") ?? formData.get("content");
      const textCaption = typeof rawText === "string" ? rawText : undefined;

      if (fileEntry && fileEntry instanceof File && fileEntry.size > 0) {
        if (fileEntry.size > MAX_VERCEL_BODY_BYTES) {
          return NextResponse.json(
            {
              ok: false,
              error: "File exceeds Vercel 4.5 MB Serverless Function body limit.",
            },
            { status: 413, headers: CORS_HEADERS }
          );
        }

        const buffer = Buffer.from(await fileEntry.arrayBuffer());
        if (buffer.byteLength > MAX_VERCEL_BODY_BYTES) {
          return NextResponse.json(
            {
              ok: false,
              error: "File exceeds Vercel 4.5 MB Serverless Function body limit.",
            },
            { status: 413, headers: CORS_HEADERS }
          );
        }

        const savedFile = await saveFileClipForBoard({
          username,
          clipId: id,
          filename: fileEntry.name || "attachment",
          mimeType: fileEntry.type || "application/octet-stream",
          buffer,
          text: textCaption,
          temporary: false,
        });

        return NextResponse.json(
          {
            ok: true,
            type: "file",
            username: savedFile.username,
            id: savedFile.clipId,
            clipId: savedFile.clipId,
            filename: savedFile.filename,
            mimeType: savedFile.mimeType,
            size: savedFile.size,
            ...(savedFile.text ? { text: savedFile.text } : {}),
            url: savedFile.url,
            downloadUrl: savedFile.downloadUrl,
            createdAt: savedFile.createdAt,
          },
          { status: 200, headers: CORS_HEADERS }
        );
      }

      if (textCaption && textCaption.trim()) {
        const saved = saveTextClip(username, id, textCaption);
        return NextResponse.json(
          {
            ok: true,
            type: "text",
            username: saved.username,
            id: saved.clipId,
            clipId: saved.clipId,
          },
          { status: 200, headers: CORS_HEADERS }
        );
      }

      return NextResponse.json(
        { ok: false, error: "Please provide a file or text." },
        { status: 400, headers: CORS_HEADERS }
      );
    } catch (error) {
      console.error("Multipart /post error:", error);
      return NextResponse.json(
        { ok: false, error: "Failed to parse multipart form data." },
        { status: 400, headers: CORS_HEADERS }
      );
    }
  }

  // Branch 2: JSON, application/x-www-form-urlencoded, or plain text
  let text = "";
  if (contentType.includes("application/json")) {
    const body = (await request.json().catch(() => ({}))) as {
      text?: unknown;
      content?: unknown;
      message?: unknown;
    };
    const raw = body.text ?? body.content ?? body.message ?? "";
    text = typeof raw === "string" ? raw : String(raw);
  } else if (contentType.includes("application/x-www-form-urlencoded")) {
    const rawBody = await request.text();
    const params = new URLSearchParams(rawBody);
    text = params.get("text") ?? params.get("content") ?? "";
  } else {
    const rawBody = await request.text();
    if (rawBody.startsWith("text=")) {
      const params = new URLSearchParams(rawBody);
      text = params.get("text") ?? rawBody;
    } else {
      text = rawBody;
    }
  }

  if (!text.trim()) {
    return NextResponse.json(
      { ok: false, error: "Text content cannot be empty." },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const saved = saveTextClip(username, id, text);
  return NextResponse.json(
    {
      ok: true,
      type: "text",
      username: saved.username,
      id: saved.clipId,
      clipId: saved.clipId,
    },
    { status: 200, headers: CORS_HEADERS }
  );
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ username: string; id: string }> }
) {
  const { username, id } = await context.params;
  const deleted = deleteClip(username, id);
  return NextResponse.json(
    { ok: true, deleted },
    { status: 200, headers: CORS_HEADERS }
  );
}
