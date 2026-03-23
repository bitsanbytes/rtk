import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createRequest, listRequests } from "@/lib/data-store";
import { defaultReviewerForDepartment, nextApprovalStep, suggestDepartment } from "@/lib/routing";

const intakeSchema = z.object({
  requesterName: z.string().min(1),
  requesterEmail: z.string().email(),
  requestType: z.string().min(1),
  dateRange: z.string().optional().default(""),
  subject: z.string().min(1),
  description: z.string().min(10)
});

export async function GET() {
  const requests = await listRequests();
  return NextResponse.json({ requests });
}

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const parsed = intakeSchema.safeParse({
    requesterName: String(formData.get("requesterName") || ""),
    requesterEmail: String(formData.get("requesterEmail") || ""),
    requestType: String(formData.get("requestType") || ""),
    dateRange: String(formData.get("dateRange") || ""),
    subject: String(formData.get("subject") || ""),
    description: String(formData.get("description") || "")
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Missing or invalid intake fields",
        issues: parsed.error.flatten()
      },
      { status: 400 }
    );
  }

  const department = suggestDepartment(parsed.data.description);
  const workflow = nextApprovalStep(department);
  const attachments = formData
    .getAll("attachments")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);
  const createdRequest = await createRequest({
    ...parsed.data,
    department,
    assignedReviewer: defaultReviewerForDepartment(department),
    attachments
  });

  return NextResponse.json({
    id: createdRequest.id,
    department,
    nextStatus: workflow.nextStatus,
    request: createdRequest
  });
}
