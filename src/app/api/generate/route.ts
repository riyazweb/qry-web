import { NextResponse } from "next/server";
import { generateSmartText } from "@/lib/ai-generator";
import { CORS_HEADERS, corsOptionsResponse } from "@/lib/cors";

export const dynamic = "force-dynamic";

export function OPTIONS() {
  return corsOptionsResponse();
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    prompt?: string;
  };
  const output = await generateSmartText(body.prompt || "");
  return NextResponse.json({ ok: true, text: output }, { headers: CORS_HEADERS });
}
