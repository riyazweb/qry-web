import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { buildZipBuffer, type ZipInputFile } from "@/lib/zip-builder";

export const dynamic = "force-dynamic";

const EXTENSION_FILES = [
  "manifest.json",
  "popup.html",
  "popup.js",
  "sidepanel.html",
  "sidepanel.js",
  "icon.png",
];

export async function GET() {
  const extDir = path.join(process.cwd(), "extension");
  const files: ZipInputFile[] = [];

  for (const filename of EXTENSION_FILES) {
    const filePath = path.join(extDir, filename);
    if (!fs.existsSync(filePath)) {
      return NextResponse.json(
        { ok: false, error: `Missing extension asset: ${filename}` },
        { status: 500 }
      );
    }
    files.push({
      name: `qryboard-extension/${filename}`,
      data: fs.readFileSync(filePath),
    });
  }

  const zipBuffer = buildZipBuffer(files);

  return new NextResponse(new Uint8Array(zipBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="qryboard-chrome-extension.zip"',
      "Content-Length": String(zipBuffer.byteLength),
      "Cache-Control": "no-store",
    },
  });
}
