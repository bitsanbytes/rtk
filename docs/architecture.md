# RTK Agent Portal Architecture

## Product Scope

This application has two connected surfaces:

1. A public-facing AI assistant embedded on the municipality website.
2. An internal request management system for Right-to-Know operations.

The public assistant should:

- Search indexed site content and return direct links.
- Answer common process questions such as fees, timelines, and submission requirements.
- Transition a resident into a structured request intake flow.
- Prefill intake fields based on the conversation when confidence is high.

The internal system should:

- Accept multi-field RTK request submissions.
- Store request attachments.
- Route requests to departments.
- Escalate reviewed requests to the solicitor for legal approval.
- Support browser-based PDF redaction with an audit trail.
- Produce a releasable redacted PDF and retain the original source file.

## Recommended Stack

- Frontend: Next.js App Router
- Backend: Next.js route handlers or a dedicated API service
- Database: PostgreSQL
- Object storage: S3-compatible bucket for original and redacted files
- Search index: OpenAI embeddings plus a vector-capable store, or PostgreSQL with pgvector
- Authentication: SSO for staff, optional public email verification for submitters
- Background jobs: queue worker for ingestion, OCR, PDF processing, deadline reminders, and notifications

## Assistant Architecture

The assistant should combine three layers:

1. Policy and website retrieval
2. Form guidance and intake capture
3. Workflow handoff

For OpenAI integration, the recommended baseline is the Responses API with `gpt-5.4` for strongest reasoning or `gpt-5-mini` for a lower-cost public assistant tier. OpenAI's model docs currently recommend `gpt-5.4` as the flagship starting point and note that current latest models are available through the Responses API and client SDKs. Source: https://developers.openai.com/api/docs/models

Use retrieval in two modes:

- Website content retrieval for public pages, policies, and FAQs.
- Request-context retrieval for internal staff, limited by role and permissions.

For content indexing:

1. Crawl approved website pages and PDFs.
2. Chunk content into searchable passages.
3. Store embeddings using `text-embedding-3-large` or a smaller cost-optimized embedding model if testing shows sufficient quality.
4. Return top passages with source URLs.

## Workflow Design

Suggested request lifecycle:

1. `draft`
2. `submitted`
3. `department_review`
4. `solicitor_review`
5. `approved`
6. `fulfilled`

Routing logic can be hybrid:

- Rule-based first pass using keywords, departments, and known document classes.
- AI classification fallback when the rules are uncertain.
- Manual reassignment by staff at any stage.

## PDF Redaction Design

Do not treat visual overlays as sufficient redaction.

Production-safe redaction should:

1. Preserve the original PDF as immutable evidence.
2. Render the PDF in the browser for review.
3. Save redaction coordinates and exemption reasons.
4. Apply server-side flattening to remove or permanently cover the underlying text and image data.
5. Generate a releasable copy and a redaction audit log.

Recommended implementation split:

- Browser: `pdf.js` viewer, selection tools, annotation UI
- Server worker: PDF flattening, OCR reflow handling, validation pass, derivative generation

## Security and Governance

- Every request and file action should generate an audit event.
- Staff access should be role-based by department and solicitor permissions.
- Uploaded files should be scanned and virus-checked before internal availability.
- Public chat logs should be retained carefully and scrubbed of secrets.
- Internal assistant retrieval must never expose drafts or privileged documents to public users.

## Suggested Milestones

1. Launch public assistant with website search and link answering.
2. Add structured intake with file uploads and confirmation emails.
3. Add staff dashboard with routing and solicitor queue.
4. Add PDF viewer, redaction coordinate capture, and release workflow.
5. Add OCR, analytics, deadline automation, and records retention policies.
