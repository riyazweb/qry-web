import { NextResponse } from "next/server";
import { clearBoard } from "@/lib/clipboard-store";
import { CORS_HEADERS, corsOptionsResponse } from "@/lib/cors";

export const dynamic = "force-dynamic";

export function OPTIONS() {
  return corsOptionsResponse();
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  clearBoard(username);
  return NextResponse.json({ ok: true }, { headers: CORS_HEADERS });
}
