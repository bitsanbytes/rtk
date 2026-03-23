import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getRequest, updateRequestWorkflow } from "@/lib/data-store";
import type { Department, RequestStatus } from "@/lib/types";

const updateSchema = z.object({
  status: z.string().optional(),
  department: z.string().optional(),
  assignedReviewer: z.string().optional(),
  note: z.string().min(1)
});

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const request = await getRequest(params.id);

  if (!request) {
    return NextResponse.json({ error: "Request not found" }, { status: 404 });
  }

  return NextResponse.json({ request });
}

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const body = await request.json();
  const parsed = updateSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid workflow payload" }, { status: 400 });
  }

  const updated = await updateRequestWorkflow({
    id: params.id,
    status: parsed.data.status as RequestStatus | undefined,
    department: parsed.data.department as Department | undefined,
    assignedReviewer: parsed.data.assignedReviewer,
    note: parsed.data.note
  });

  if (!updated) {
    return NextResponse.json({ error: "Request not found" }, { status: 404 });
  }

  return NextResponse.json({ request: updated });
}
