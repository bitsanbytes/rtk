import { NextRequest, NextResponse } from "next/server";
import { generateReleaseCopy } from "@/lib/data-store";

export async function POST(request: NextRequest) {
  const body = (await request.json()) as { attachmentId?: string };

  if (!body.attachmentId) {
    return NextResponse.json({ error: "attachmentId is required" }, { status: 400 });
  }

  const attachment = await generateReleaseCopy(body.attachmentId);

  if (!attachment) {
    return NextResponse.json({ error: "Attachment not found" }, { status: 404 });
  }

  return NextResponse.json({
    attachment,
    url: `/api/files/${attachment.id}`
  });
}
