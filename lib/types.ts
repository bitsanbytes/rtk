export type Department =
  | "Police"
  | "Planning"
  | "Finance"
  | "Public Works"
  | "Clerk"
  | "Solicitor";

export type RequestStatus =
  | "draft"
  | "submitted"
  | "department_review"
  | "solicitor_review"
  | "approved"
  | "fulfilled";

export type IntakeField = {
  id: string;
  label: string;
  type: "text" | "email" | "date" | "textarea" | "select" | "file";
  required?: boolean;
  options?: string[];
  helpText?: string;
};

export type SiteDocument = {
  id: string;
  title: string;
  href: string;
  summary: string;
  keywords: string[];
};

export type AssistantLink = {
  label: string;
  href: string;
};

export type AssistantAnswer = {
  message: string;
  links: AssistantLink[];
  mode?: "fallback" | "openai";
  citations?: string[];
  suggestedAction?: "open_form" | "upload_document" | "route_request" | "none";
};

export type AttachmentKind = "supporting_document" | "release_copy";

export type AttachmentRecord = {
  id: string;
  requestId: string | null;
  fileName: string;
  mimeType: string;
  byteSize: number;
  uploadedAt: string;
  kind: AttachmentKind;
  storagePath: string;
  sourceAttachmentId?: string | null;
};

export type RedactionRecord = {
  id: string;
  attachmentId: string;
  pageNumber: number;
  x: number;
  y: number;
  width: number;
  height: number;
  reason: string;
  createdAt: string;
};

export type AuditEvent = {
  id: string;
  requestId: string | null;
  action: string;
  detail: string;
  createdAt: string;
};

export type RequestRecord = {
  id: string;
  requesterName: string;
  requesterEmail: string;
  department: Department;
  status: RequestStatus;
  requestType: string;
  dateRange: string;
  subject: string;
  description: string;
  submittedAt: string;
  assignedReviewer: string;
  updatedAt: string;
};

export type HydratedRequestRecord = RequestRecord & {
  attachments: AttachmentRecord[];
};

export type RedactionInput = Pick<RedactionRecord, "pageNumber" | "x" | "y" | "width" | "height" | "reason">;

export type DatabaseShape = {
  requests: RequestRecord[];
  attachments: AttachmentRecord[];
  redactions: RedactionRecord[];
  auditEvents: AuditEvent[];
};
