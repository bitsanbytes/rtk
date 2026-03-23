import { NextRequest, NextResponse } from "next/server";
import { listRedactions, saveRedactions } from "@/lib/data-store";
import type { RedactionInput } from "@/lib/types";

export async function GET(request: NextRequest) {
  const attachmentId = request.nextUrl.searchParams.get("attachmentId");

  if (!attachmentId) {
    return NextResponse.json({ error: "attachmentId is required" }, { status: 400 });
  }

  const redactions = await listRedactions(attachmentId);
  return NextResponse.json({ redactions });
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as {
    attachmentId?: string;
    redactions?: RedactionInput[];
  };

  if (!body.attachmentId || !body.redactions) {
    return NextResponse.json({ error: "attachmentId and redactions are required" }, { status: 400 });
  }

  const redactions = await saveRedactions(body.attachmentId, body.redactions);
  return NextResponse.json({ redactions });
}
