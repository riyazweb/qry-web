import { NextResponse } from "next/server";
import { getBoardData } from "@/lib/clipboard-store";
import { CORS_HEADERS, corsOptionsResponse } from "@/lib/cors";

export const dynamic = "force-dynamic";

export function OPTIONS() {
  return corsOptionsResponse();
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  const data = getBoardData(username);
  return NextResponse.json(data, {
    headers: {
      ...CORS_HEADERS,
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}
