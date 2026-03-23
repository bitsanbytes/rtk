"use client";

import { useEffect, useState, useTransition } from "react";
import type { Department, HydratedRequestRecord, RequestStatus } from "@/lib/types";

const departmentOptions: Department[] = ["Police", "Planning", "Finance", "Public Works", "Clerk", "Solicitor"];

type WorkflowAction = {
  label: string;
  status: RequestStatus;
  note: string;
};

function nextActionForStatus(status: RequestStatus): WorkflowAction | null {
  switch (status) {
    case "submitted":
      return {
        label: "Start department review",
        status: "department_review",
        note: "Moved into department review."
      };
    case "department_review":
      return {
        label: "Send to solicitor",
        status: "solicitor_review",
        note: "Routed to solicitor for legal review."
      };
    case "solicitor_review":
      return {
        label: "Approve request",
        status: "approved",
        note: "Solicitor approved the request for release preparation."
      };
    case "approved":
      return {
        label: "Mark fulfilled",
        status: "fulfilled",
        note: "Request fulfilled and ready for final delivery."
      };
    default:
      return null;
  }
}

export function WorkflowBoard() {
  const [requests, setRequests] = useState<HydratedRequestRecord[]>([]);
  const [departments, setDepartments] = useState<Record<string, Department>>({});
  const [isPending, startTransition] = useTransition();

  async function loadRequests() {
    const response = await fetch("/api/requests", { cache: "no-store" });
    const data = (await response.json()) as { requests: HydratedRequestRecord[] };
    setRequests(data.requests);
    setDepartments(
      data.requests.reduce<Record<string, Department>>((accumulator, request) => {
        accumulator[request.id] = request.department;
        return accumulator;
      }, {})
    );
  }

  useEffect(() => {
    void loadRequests();
  }, []);

  function patchRequest(id: string, payload: { status?: RequestStatus; department?: Department; note: string }) {
    startTransition(async () => {
      await fetch(`/api/requests/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      await loadRequests();
    });
  }

  const departmentReviewCount = requests.filter((request) =>
    request.status === "submitted" || request.status === "department_review"
  ).length;
  const solicitorCount = requests.filter((request) => request.status === "solicitor_review").length;
  const redactionCount = requests.filter((request) =>
    request.attachments.some((attachment) => attachment.mimeType === "application/pdf")
  ).length;

  return (
    <div className="panel stack">
      <div className="stack">
        <div className="kicker">Internal operations</div>
        <h2>Department and solicitor workflow</h2>
        <p>
          Requests now load from the local request store and can move through intake, department review, solicitor approval, and fulfillment.
        </p>
      </div>

      <div className="three-col">
        <div className="metric">
          <span className="small">Department review</span>
          <strong>{departmentReviewCount}</strong>
          <span className="small">Submitted or active departmental requests</span>
        </div>
        <div className="metric">
          <span className="small">Solicitor queue</span>
          <strong>{solicitorCount}</strong>
          <span className="small">Awaiting legal approval</span>
        </div>
        <div className="metric">
          <span className="small">PDF matters</span>
          <strong>{redactionCount}</strong>
          <span className="small">Requests with attached PDFs</span>
        </div>
      </div>

      <div className="request-list">
        {requests.map((request) => {
          const nextAction = nextActionForStatus(request.status);

          return (
            <div className="request-card" key={request.id}>
              <div className={request.status === "solicitor_review" ? "status warn" : "status"}>
                {request.status.replaceAll("_", " ")}
              </div>
              <div className="stack">
                <strong>{request.id}</strong>
                <p>{request.subject}</p>
                <p className="small">
                  {request.department} review, assigned to {request.assignedReviewer}
                </p>
              </div>

              <div className="chip-row">
                {request.attachments.length > 0 ? (
                  request.attachments.map((attachment) => (
                    <a className="chip" href={`/api/files/${attachment.id}`} key={attachment.id} target="_blank">
                      {attachment.fileName}
                    </a>
                  ))
                ) : (
                  <span className="chip">No attachments yet</span>
                )}
              </div>

              <div className="two-col compact-grid">
                <label className="label">
                  Route department
                  <select
                    className="select"
                    onChange={(event) =>
                      setDepartments((current) => ({
                        ...current,
                        [request.id]: event.target.value as Department
                      }))
                    }
                    value={departments[request.id] || request.department}
                  >
                    {departmentOptions.map((department) => (
                      <option key={department} value={department}>
                        {department}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="actions actions-tight">
                  <button
                    className="btn-secondary"
                    disabled={isPending}
                    onClick={() =>
                      patchRequest(request.id, {
                        department: departments[request.id] || request.department,
                        note: `Department changed to ${departments[request.id] || request.department}.`
                      })
                    }
                    type="button"
                  >
                    Save route
                  </button>
                  {nextAction ? (
                    <button
                      className="btn"
                      disabled={isPending}
                      onClick={() =>
                        patchRequest(request.id, {
                          status: nextAction.status,
                          note: nextAction.note
                        })
                      }
                      type="button"
                    >
                      {nextAction.label}
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
