import { NextResponse } from "next/server";
import { generateSmartText } from "@/lib/ai-generator";
import { CORS_HEADERS, corsOptionsResponse } from "@/lib/cors";

export const dynamic = "force-dynamic";

export function OPTIONS() {
  return corsOptionsResponse();
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ prompt?: string[] }> }
) {
  const { prompt } = await context.params;
  const combined = (prompt ?? [])
    .map((segment) => decodeURIComponent(segment))
    .join("/");

  const output = await generateSmartText(combined);
  return new NextResponse(output, {
    status: 200,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
