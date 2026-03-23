import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, rgb } from "pdf-lib";
import { seededDatabase } from "@/lib/mock-data";
import type {
  AttachmentRecord,
  DatabaseShape,
  Department,
  HydratedRequestRecord,
  RedactionInput,
  RedactionRecord,
  RequestRecord,
  RequestStatus
} from "@/lib/types";

const runtimeRoot = path.join(process.cwd(), "storage", "runtime");
const filesRoot = path.join(runtimeRoot, "files");
const databaseFile = path.join(runtimeRoot, "db.json");

function cloneSeed() {
  return JSON.parse(JSON.stringify(seededDatabase)) as DatabaseShape;
}

async function ensureStorage() {
  await mkdir(filesRoot, { recursive: true });

  try {
    await readFile(databaseFile, "utf8");
  } catch {
    await writeFile(databaseFile, JSON.stringify(cloneSeed(), null, 2), "utf8");
  }
}

async function readDatabase() {
  await ensureStorage();
  const raw = await readFile(databaseFile, "utf8");
  return JSON.parse(raw) as DatabaseShape;
}

async function writeDatabase(database: DatabaseShape) {
  await ensureStorage();
  await writeFile(databaseFile, JSON.stringify(database, null, 2), "utf8");
}

function sanitizeFileName(fileName: string) {
  return fileName.replace(/[^a-zA-Z0-9._-]/g, "-");
}

function buildHydratedRequests(database: DatabaseShape) {
  return database.requests
    .map((request) => ({
      ...request,
      attachments: database.attachments.filter((attachment) => attachment.requestId === request.id)
    }))
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
}

export async function listRequests(): Promise<HydratedRequestRecord[]> {
  const database = await readDatabase();
  return buildHydratedRequests(database);
}

export async function getRequest(id: string): Promise<HydratedRequestRecord | null> {
  const requests = await listRequests();
  return requests.find((request) => request.id === id) ?? null;
}

export async function createAttachmentFromFile(file: File, requestId: string | null, kind: AttachmentRecord["kind"]) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const safeName = sanitizeFileName(file.name || "upload.bin");
  const attachmentId = crypto.randomUUID();
  const storagePath = path.join(filesRoot, `${attachmentId}-${safeName}`);

  await writeFile(storagePath, buffer);

  const attachment: AttachmentRecord = {
    id: attachmentId,
    requestId,
    fileName: safeName,
    mimeType: file.type || "application/octet-stream",
    byteSize: buffer.byteLength,
    uploadedAt: new Date().toISOString(),
    kind,
    storagePath,
    sourceAttachmentId: null
  };

  return attachment;
}

export async function createRequest(input: {
  requesterName: string;
  requesterEmail: string;
  subject: string;
  description: string;
  requestType: string;
  dateRange: string;
  department: Department;
  assignedReviewer: string;
  attachments: File[];
}) {
  const database = await readDatabase();
  const now = new Date().toISOString();
  const id = `RTK-${new Date().getUTCFullYear()}-${String(database.requests.length + 1001).padStart(4, "0")}`;

  const request: RequestRecord = {
    id,
    requesterName: input.requesterName,
    requesterEmail: input.requesterEmail,
    subject: input.subject,
    description: input.description,
    requestType: input.requestType,
    dateRange: input.dateRange,
    department: input.department,
    status: "submitted",
    submittedAt: now,
    assignedReviewer: input.assignedReviewer,
    updatedAt: now
  };

  const attachments: AttachmentRecord[] = [];
  for (const file of input.attachments) {
    attachments.push(await createAttachmentFromFile(file, id, "supporting_document"));
  }

  database.requests.unshift(request);
  database.attachments.unshift(...attachments);
  database.auditEvents.unshift({
    id: crypto.randomUUID(),
    requestId: id,
    action: "request_created",
    detail: `Request submitted and routed to ${input.department}.`,
    createdAt: now
  });

  await writeDatabase(database);

  return {
    ...request,
    attachments
  } satisfies HydratedRequestRecord;
}

export async function uploadStandaloneFile(file: File, requestId: string | null = null) {
  const database = await readDatabase();
  const attachment = await createAttachmentFromFile(file, requestId, "supporting_document");

  database.attachments.unshift(attachment);
  database.auditEvents.unshift({
    id: crypto.randomUUID(),
    requestId,
    action: "attachment_uploaded",
    detail: `${attachment.fileName} uploaded.`,
    createdAt: attachment.uploadedAt
  });

  await writeDatabase(database);
  return attachment;
}

export async function updateRequestWorkflow(input: {
  id: string;
  status?: RequestStatus;
  department?: Department;
  assignedReviewer?: string;
  note: string;
}) {
  const database = await readDatabase();
  const request = database.requests.find((entry) => entry.id === input.id);

  if (!request) {
    return null;
  }

  if (input.status) {
    request.status = input.status;
  }

  if (input.department) {
    request.department = input.department;
  }

  if (input.assignedReviewer) {
    request.assignedReviewer = input.assignedReviewer;
  }

  request.updatedAt = new Date().toISOString();

  database.auditEvents.unshift({
    id: crypto.randomUUID(),
    requestId: request.id,
    action: "workflow_updated",
    detail: input.note,
    createdAt: request.updatedAt
  });

  await writeDatabase(database);
  return getRequest(request.id);
}

export async function getAttachment(id: string) {
  const database = await readDatabase();
  return database.attachments.find((attachment) => attachment.id === id) ?? null;
}

export async function listRedactions(attachmentId: string) {
  const database = await readDatabase();
  return database.redactions.filter((redaction) => redaction.attachmentId === attachmentId);
}

export async function saveRedactions(attachmentId: string, redactions: RedactionInput[]) {
  const database = await readDatabase();
  const now = new Date().toISOString();
  const preserved = database.redactions.filter((redaction) => redaction.attachmentId !== attachmentId);
  const saved: RedactionRecord[] = redactions.map((redaction) => ({
    ...redaction,
    id: crypto.randomUUID(),
    attachmentId,
    createdAt: now
  }));

  database.redactions = [...saved, ...preserved];
  database.auditEvents.unshift({
    id: crypto.randomUUID(),
    requestId: database.attachments.find((attachment) => attachment.id === attachmentId)?.requestId ?? null,
    action: "redactions_saved",
    detail: `${saved.length} redaction area(s) saved.`,
    createdAt: now
  });

  await writeDatabase(database);
  return saved;
}

export async function generateReleaseCopy(attachmentId: string) {
  const database = await readDatabase();
  const attachment = database.attachments.find((entry) => entry.id === attachmentId);

  if (!attachment) {
    return null;
  }

  const originalBytes = await readFile(attachment.storagePath);
  const pdfDocument = await PDFDocument.load(originalBytes);
  const redactions = database.redactions.filter((entry) => entry.attachmentId === attachmentId);

  for (const redaction of redactions) {
    const page = pdfDocument.getPage(redaction.pageNumber - 1);
    if (!page) {
      continue;
    }

    const width = page.getWidth();
    const height = page.getHeight();

    page.drawRectangle({
      x: redaction.x * width,
      y: height - (redaction.y + redaction.height) * height,
      width: redaction.width * width,
      height: redaction.height * height,
      color: rgb(0, 0, 0)
    });
  }

  const renderedBytes = await pdfDocument.save();
  const releaseId = crypto.randomUUID();
  const releaseName = attachment.fileName.replace(/\.pdf$/i, "") + "-release-copy.pdf";
  const storagePath = path.join(filesRoot, `${releaseId}-${sanitizeFileName(releaseName)}`);

  await writeFile(storagePath, renderedBytes);

  const releaseAttachment: AttachmentRecord = {
    id: releaseId,
    requestId: attachment.requestId,
    fileName: sanitizeFileName(releaseName),
    mimeType: "application/pdf",
    byteSize: renderedBytes.byteLength,
    uploadedAt: new Date().toISOString(),
    kind: "release_copy",
    storagePath,
    sourceAttachmentId: attachment.id
  };

  database.attachments.unshift(releaseAttachment);
  database.auditEvents.unshift({
    id: crypto.randomUUID(),
    requestId: attachment.requestId,
    action: "release_copy_generated",
    detail: `Release copy generated from ${attachment.fileName}.`,
    createdAt: releaseAttachment.uploadedAt
  });

  await writeDatabase(database);
  return releaseAttachment;
}
