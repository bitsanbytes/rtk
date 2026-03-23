import { readFile } from "node:fs/promises";
import { NextResponse } from "next/server";
import { getAttachment } from "@/lib/data-store";

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const attachment = await getAttachment(params.id);

  if (!attachment) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const bytes = await readFile(attachment.storagePath);

  return new NextResponse(bytes, {
    headers: {
      "Content-Type": attachment.mimeType,
      "Content-Disposition": `inline; filename="${attachment.fileName}"`,
      "Cache-Control": "no-store"
    }
  });
}
