"use client";

import type { PointerEvent as ReactPointerEvent } from "react";
import { useEffect, useRef, useState, useTransition } from "react";
import type { AttachmentRecord, HydratedRequestRecord, RedactionInput, RedactionRecord } from "@/lib/types";

export function RedactionStudio() {
  const [requests, setRequests] = useState<HydratedRequestRecord[]>([]);
  const [requestId, setRequestId] = useState("");
  const [attachmentId, setAttachmentId] = useState("");
  const [pageNumber, setPageNumber] = useState(1);
  const [pageCount, setPageCount] = useState(1);
  const [redactions, setRedactions] = useState<RedactionRecord[]>([]);
  const [pendingReason, setPendingReason] = useState("Personal identifying information");
  const [releaseUrl, setReleaseUrl] = useState("");
  const [notice, setNotice] = useState("Upload or select a PDF, then drag a box over the rendered page to create redactions.");
  const [isPending, startTransition] = useTransition();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  async function loadRequests() {
    const response = await fetch("/api/requests", { cache: "no-store" });
    const data = (await response.json()) as { requests: HydratedRequestRecord[] };
    setRequests(data.requests);

    if (!requestId && data.requests[0]) {
      setRequestId(data.requests[0].id);
      const firstPdf = data.requests[0].attachments.find((attachment) => attachment.mimeType === "application/pdf");
      if (firstPdf) {
        setAttachmentId(firstPdf.id);
      }
    }
  }

  useEffect(() => {
    void loadRequests();
  }, []);

  const selectedRequest = requests.find((request) => request.id === requestId) ?? null;
  const pdfAttachments = (selectedRequest?.attachments ?? []).filter((attachment) => attachment.mimeType === "application/pdf");
  const selectedAttachment = pdfAttachments.find((attachment) => attachment.id === attachmentId) ?? null;

  useEffect(() => {
    if (!selectedRequest) {
      return;
    }

    if (!pdfAttachments.some((attachment) => attachment.id === attachmentId)) {
      const firstPdf = pdfAttachments[0];
      setAttachmentId(firstPdf?.id ?? "");
    }
  }, [attachmentId, pdfAttachments, selectedRequest]);

  useEffect(() => {
    if (!attachmentId) {
      setRedactions([]);
      return;
    }

    void (async () => {
      const response = await fetch(`/api/redactions?attachmentId=${attachmentId}`, { cache: "no-store" });
      const data = (await response.json()) as { redactions: RedactionRecord[] };
      setRedactions(data.redactions);
      setReleaseUrl("");
    })();
  }, [attachmentId]);

  useEffect(() => {
    if (!selectedAttachment || !canvasRef.current) {
      const canvas = canvasRef.current;
      const context = canvas?.getContext("2d");
      if (canvas && context) {
        context.clearRect(0, 0, canvas.width, canvas.height);
      }
      return;
    }

    void (async () => {
      const pdfjs = await import("pdfjs-dist/build/pdf.mjs");
      pdfjs.GlobalWorkerOptions.workerSrc = "//unpkg.com/pdfjs-dist@5.4.149/build/pdf.worker.min.mjs";

      const loadingTask = pdfjs.getDocument(`/api/files/${selectedAttachment.id}`);
      const document = await loadingTask.promise;
      setPageCount(document.numPages);

      const page = await document.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1.15 });
      const canvas = canvasRef.current;
      if (!canvas) {
        return;
      }

      const context = canvas.getContext("2d");

      if (!context) {
        return;
      }

      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvasContext: context, viewport }).promise;
    })();
  }, [pageNumber, selectedAttachment]);

  function toNormalizedRectangle(startX: number, startY: number, endX: number, endY: number) {
    const overlay = overlayRef.current;
    if (!overlay) {
      return null;
    }

    const bounds = overlay.getBoundingClientRect();
    const x1 = Math.max(0, Math.min(startX, endX) - bounds.left);
    const y1 = Math.max(0, Math.min(startY, endY) - bounds.top);
    const x2 = Math.min(bounds.width, Math.max(startX, endX) - bounds.left);
    const y2 = Math.min(bounds.height, Math.max(startY, endY) - bounds.top);

    if (x2 - x1 < 8 || y2 - y1 < 8) {
      return null;
    }

    return {
      pageNumber,
      x: x1 / bounds.width,
      y: y1 / bounds.height,
      width: (x2 - x1) / bounds.width,
      height: (y2 - y1) / bounds.height,
      reason: pendingReason
    } satisfies RedactionInput;
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    dragStartRef.current = { x: event.clientX, y: event.clientY };
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (!selectedAttachment || !dragStartRef.current) {
      return;
    }

    const rectangle = toNormalizedRectangle(
      dragStartRef.current.x,
      dragStartRef.current.y,
      event.clientX,
      event.clientY
    );

    dragStartRef.current = null;

    if (!rectangle) {
      return;
    }

    setRedactions((current) => [
      ...current,
      {
        id: `draft-${crypto.randomUUID()}`,
        attachmentId: selectedAttachment.id,
        createdAt: new Date().toISOString(),
        ...rectangle
      }
    ]);
  }

  function saveCurrentRedactions() {
    if (!selectedAttachment) {
      return;
    }

    startTransition(async () => {
      const payload = redactions
        .filter((redaction) => redaction.attachmentId === selectedAttachment.id)
        .map(({ pageNumber: page, x, y, width, height, reason }) => ({
          pageNumber: page,
          x,
          y,
          width,
          height,
          reason
        }));

      await fetch("/api/redactions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          attachmentId: selectedAttachment.id,
          redactions: payload
        })
      });

      const refreshed = await fetch(`/api/redactions?attachmentId=${selectedAttachment.id}`, { cache: "no-store" });
      const data = (await refreshed.json()) as { redactions: RedactionRecord[] };
      setRedactions(data.redactions);
      setNotice("Redactions saved for this PDF.");
    });
  }

  function generateReleaseCopy() {
    if (!selectedAttachment) {
      return;
    }

    startTransition(async () => {
      const response = await fetch("/api/redactions/release", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ attachmentId: selectedAttachment.id })
      });

      const data = (await response.json()) as { url?: string };
      if (data.url) {
        setReleaseUrl(data.url);
        setNotice("Release copy generated. This prototype draws permanent black boxes into a derivative PDF.");
        await loadRequests();
      }
    });
  }

  function uploadPdf(file: File) {
    if (!requestId) {
      return;
    }

    startTransition(async () => {
      const formData = new FormData();
      formData.set("file", file);
      formData.set("requestId", requestId);

      const response = await fetch("/api/uploads", {
        method: "POST",
        body: formData
      });

      const data = (await response.json()) as { attachment?: AttachmentRecord };
      if (data.attachment) {
        await loadRequests();
        setAttachmentId(data.attachment.id);
        setNotice(`${data.attachment.fileName} uploaded and ready for review.`);
      }
    });
  }

  const visibleRedactions = redactions.filter(
    (redaction) => redaction.attachmentId === attachmentId && redaction.pageNumber === pageNumber
  );

  return (
    <div className="panel stack">
      <div className="stack">
        <div className="kicker">Document handling</div>
        <h2>Browser-based PDF redaction</h2>
        <p>
          Upload a PDF, render it in the browser, drag redaction boxes on a page, save those coordinates, and generate a derivative release copy.
        </p>
      </div>

      <div className="two-col">
        <label className="label">
          Request
          <select
            className="select"
            onChange={(event) => {
              setRequestId(event.target.value);
              setPageNumber(1);
              setReleaseUrl("");
            }}
            value={requestId}
          >
            <option value="">Select a request...</option>
            {requests.map((request) => (
              <option key={request.id} value={request.id}>
                {request.id} - {request.subject}
              </option>
            ))}
          </select>
        </label>

        <label className="label">
          PDF attachment
          <select
            className="select"
            onChange={(event) => {
              setAttachmentId(event.target.value);
              setPageNumber(1);
            }}
            value={attachmentId}
          >
            <option value="">Select a PDF...</option>
            {pdfAttachments.map((attachment) => (
              <option key={attachment.id} value={attachment.id}>
                {attachment.fileName} {attachment.kind === "release_copy" ? "(release copy)" : ""}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="label">
        Upload PDF to selected request
        <div className="upload-box">
          <input
            accept="application/pdf"
            className="input"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) {
                uploadPdf(file);
              }
            }}
            type="file"
          />
          <p className="small">Only PDFs are redaction-ready in this prototype.</p>
        </div>
      </label>

      <div className="two-col compact-grid">
        <label className="label">
          Exemption / reason
          <input className="input" onChange={(event) => setPendingReason(event.target.value)} value={pendingReason} />
        </label>
        <div className="actions actions-tight">
          <button
            className="btn-secondary"
            disabled={isPending || pageNumber <= 1}
            onClick={() => setPageNumber((current) => Math.max(1, current - 1))}
            type="button"
          >
            Previous page
          </button>
          <button
            className="btn-secondary"
            disabled={isPending || pageNumber >= pageCount}
            onClick={() => setPageNumber((current) => Math.min(pageCount, current + 1))}
            type="button"
          >
            Next page
          </button>
          <button
            className="btn-secondary"
            disabled={isPending || visibleRedactions.length === 0}
            onClick={() =>
              setRedactions((current) =>
                current.filter((redaction) => !(redaction.attachmentId === attachmentId && redaction.pageNumber === pageNumber))
              )
            }
            type="button"
          >
            Clear page
          </button>
        </div>
      </div>

      <div className="redaction-stage stack">
        <div
          className="pdf-stage"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          ref={overlayRef}
        >
          <canvas className="pdf-canvas" ref={canvasRef} />
          {visibleRedactions.map((redaction) => (
            <div
              className="redaction-box"
              key={redaction.id}
              style={{
                left: `${redaction.x * 100}%`,
                top: `${redaction.y * 100}%`,
                width: `${redaction.width * 100}%`,
                height: `${redaction.height * 100}%`
              }}
            />
          ))}
        </div>
        <div className="chip-row">
          <span className="chip">Page {pageNumber} of {pageCount}</span>
          <span className="chip">{visibleRedactions.length} redactions on this page</span>
          {selectedAttachment ? (
            <a className="chip" href={`/api/files/${selectedAttachment.id}`} target="_blank">
              Open original PDF
            </a>
          ) : null}
          {releaseUrl ? (
            <a className="chip" href={releaseUrl} target="_blank">
              Open release copy
            </a>
          ) : null}
        </div>
        <p className="small">{notice}</p>
      </div>

      <div className="actions">
        <button className="btn-secondary" disabled={isPending || !selectedAttachment} onClick={saveCurrentRedactions} type="button">
          Save redactions
        </button>
        <button className="btn" disabled={isPending || !selectedAttachment} onClick={generateReleaseCopy} type="button">
          Generate release copy
        </button>
      </div>
    </div>
  );
}
