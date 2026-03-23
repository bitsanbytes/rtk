"use client";

import { useEffect, useState, useTransition } from "react";
import { intakeFields } from "@/lib/mock-data";
import { suggestDepartment } from "@/lib/routing";

export function IntakeForm() {
  const [description, setDescription] = useState("");
  const [result, setResult] = useState<null | { id: string; department: string; nextStatus: string }>(null);
  const [suggestedDepartment, setSuggestedDepartment] = useState("Clerk");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setSuggestedDepartment(suggestDepartment(description));
  }, [description]);

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const response = await fetch("/api/requests", {
        method: "POST",
        body: formData
      });

      const data = (await response.json()) as { id: string; department: string; nextStatus: string };
      setResult(data);
      if (response.ok) {
        setDescription("");
      }
    });
  }

  return (
    <div className="panel stack">
      <div className="stack">
        <div className="kicker">Public intake</div>
        <h2>Structured RTK request form</h2>
        <p>
          The assistant can prefill this form, capture multiple fields, accept supporting documents, and assign the request to a department before solicitor review.
        </p>
      </div>

      <form action={onSubmit} className="stack">
        <div className="two-col">
          {intakeFields
            .filter((field) => field.type !== "textarea" && field.type !== "file")
            .map((field) => (
              <label className="label" key={field.id}>
                {field.label}
                {field.type === "select" ? (
                  <select className="select" defaultValue="" name={field.id} required={field.required}>
                    <option disabled value="">
                      Select...
                    </option>
                    {field.options?.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input className="input" name={field.id} required={field.required} type={field.type} />
                )}
                {field.helpText ? <span className="small">{field.helpText}</span> : null}
              </label>
            ))}
        </div>

        <label className="label">
          Detailed description
          <textarea
            className="textarea"
            name="description"
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Describe the records, relevant dates, addresses, projects, report numbers, or named officials."
            required
            value={description}
          />
          <span className="small">Current routing suggestion: {suggestedDepartment}</span>
        </label>

        <label className="label">
          Supporting documents
          <div className="upload-box">
            <input className="input" multiple name="attachments" type="file" />
            <p className="small">Accept PDFs, screenshots, or prior correspondence. Files should be stored in object storage and linked to the request record.</p>
          </div>
        </label>

        <div className="actions">
          <button className="btn" disabled={isPending} type="submit">
            {isPending ? "Submitting..." : "Create request"}
          </button>
        </div>
      </form>

      {result ? (
        <div className="card stack">
          <div className="status">Request {result.id} created</div>
          <p>
            Routed to <strong>{result.department}</strong> with next step <strong>{result.nextStatus}</strong>. Final approval then moves to the solicitor queue.
          </p>
          <a className="chip" href="/staff/dashboard">
            Open staff dashboard
          </a>
        </div>
      ) : null}
    </div>
  );
}
