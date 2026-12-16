import { NextResponse } from "next/server";
import { getUploadedFile } from "@/lib/clipboard-store";
import { CORS_HEADERS, corsOptionsResponse } from "@/lib/cors";

export const dynamic = "force-dynamic";

export function OPTIONS() {
  return corsOptionsResponse();
}

export async function GET(
  request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const file = await getUploadedFile(filename);

  if (!file) {
    return new NextResponse("File not found or expired.", {
      status: 404,
      headers: CORS_HEADERS,
    });
  }

  const { searchParams } = new URL(request.url);
  const forceDownload =
    searchParams.get("download") === "1" ||
    searchParams.get("download") === "true";

  const dispositionType = forceDownload ? "attachment" : "inline";
  const safeAsciiName = file.filename.replace(/"/g, "");
  const encodedName = encodeURIComponent(file.filename);

  return new NextResponse(new Uint8Array(file.buffer), {
    status: 200,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": file.mimeType || "application/octet-stream",
      "Content-Disposition": `${dispositionType}; filename="${safeAsciiName}"; filename*=UTF-8''${encodedName}`,
      "Content-Length": String(file.buffer.byteLength),
      "Cache-Control": "no-store",
    },
  });
}
