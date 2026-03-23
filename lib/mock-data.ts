import type { DatabaseShape, IntakeField, SiteDocument } from "@/lib/types";

export const intakeFields: IntakeField[] = [
  {
    id: "requesterName",
    label: "Requester name",
    type: "text",
    required: true
  },
  {
    id: "requesterEmail",
    label: "Requester email",
    type: "email",
    required: true
  },
  {
    id: "subject",
    label: "Request subject",
    type: "text",
    required: true
  },
  {
    id: "requestType",
    label: "Request type",
    type: "select",
    required: true,
    options: ["Public records", "Police report", "Contract", "Invoice", "Meeting materials"]
  },
  {
    id: "dateRange",
    label: "Relevant date range",
    type: "text",
    helpText: "Example: January 1, 2025 to March 1, 2025"
  },
  {
    id: "department",
    label: "Likely department",
    type: "select",
    required: true,
    options: ["Police", "Planning", "Finance", "Public Works", "Clerk"]
  },
  {
    id: "description",
    label: "Detailed description",
    type: "textarea",
    required: true
  },
  {
    id: "attachments",
    label: "Supporting documents",
    type: "file",
    helpText: "Upload letters, screenshots, prior correspondence, or PDFs."
  }
];

export const siteDocuments: SiteDocument[] = [
  {
    id: "doc-rules",
    title: "Right-to-Know Request Rules",
    href: "/policy/right-to-know",
    summary: "Explains timelines, exemptions, fees, and response process for public records requests.",
    keywords: ["right to know", "records", "timeline", "fees", "exemption", "policy"]
  },
  {
    id: "doc-police",
    title: "Police Department Open Records",
    href: "/departments/police/open-records",
    summary: "Police records guidance, incident report limitations, and disclosure rules.",
    keywords: ["police", "incident", "report", "record", "department"]
  },
  {
    id: "doc-finance",
    title: "Finance Office Contracts and Invoices",
    href: "/departments/finance/contracts",
    summary: "Public access guidance for municipal contracts, invoices, and procurement records.",
    keywords: ["finance", "contracts", "invoices", "procurement"]
  },
  {
    id: "doc-form",
    title: "Submit a Right-to-Know Request",
    href: "/requests/new",
    summary: "Public intake form for new requests with document upload support.",
    keywords: ["submit", "form", "request", "upload"]
  }
];

export const seededDatabase: DatabaseShape = {
  requests: [
    {
      id: "RTK-2026-0142",
      requesterName: "Alex Warren",
      requesterEmail: "alex@example.org",
      department: "Finance",
      status: "department_review",
      requestType: "Invoice",
      dateRange: "January 1, 2025 to December 31, 2025",
      subject: "Invoices for bridge repair contract",
      description: "Seeking invoices, payment approvals, and change orders for the bridge repair project.",
      submittedAt: "2026-03-18T10:30:00.000Z",
      assignedReviewer: "Dana Rivera",
      updatedAt: "2026-03-18T10:30:00.000Z"
    },
    {
      id: "RTK-2026-0143",
      requesterName: "Morgan Lee",
      requesterEmail: "morgan@example.org",
      department: "Police",
      status: "solicitor_review",
      requestType: "Police report",
      dateRange: "January 1, 2025 to December 31, 2025",
      subject: "2025 body camera retention policy",
      description: "Seeking policy memos, retention schedules, and related directives for body camera footage.",
      submittedAt: "2026-03-19T13:15:00.000Z",
      assignedReviewer: "Solicitor Quinn",
      updatedAt: "2026-03-20T15:45:00.000Z"
    },
    {
      id: "RTK-2026-0144",
      requesterName: "Jordan Kim",
      requesterEmail: "jordan@example.org",
      department: "Planning",
      status: "approved",
      requestType: "Meeting materials",
      dateRange: "February 1, 2026 to February 28, 2026",
      subject: "Zoning hearing exhibits",
      description: "Seeking exhibits, minutes, and staff memos for the February zoning hearing.",
      submittedAt: "2026-03-21T09:00:00.000Z",
      assignedReviewer: "Avery Patel",
      updatedAt: "2026-03-22T11:00:00.000Z"
    }
  ],
  attachments: [],
  redactions: [],
  auditEvents: [
    {
      id: "audit-seed-1",
      requestId: "RTK-2026-0142",
      action: "request_seeded",
      detail: "Prototype request seeded into the local JSON store.",
      createdAt: "2026-03-18T10:30:00.000Z"
    }
  ]
};
