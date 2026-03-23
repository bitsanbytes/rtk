import { NextResponse } from "next/server";
import { uploadStandaloneFile } from "@/lib/data-store";

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get("file");
  const requestId = String(formData.get("requestId") || "") || null;

  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "A file upload is required." }, { status: 400 });
  }

  const attachment = await uploadStandaloneFile(file, requestId);

  return NextResponse.json({
    ok: true,
    attachment,
    url: `/api/files/${attachment.id}`
  });
}
