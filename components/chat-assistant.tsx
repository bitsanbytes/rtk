"use client";

import { useState, useTransition } from "react";
import type { AssistantAnswer } from "@/lib/types";

const starterMessages: AssistantAnswer[] = [
  {
    message:
      "Ask about records, fees, timelines, or how to submit a request. I can also point you to the intake form.",
    links: [
      { label: "Right-to-Know rules", href: "/policy/right-to-know" },
      { label: "Start a request", href: "/requests/new" }
    ]
  }
];

export function ChatAssistant() {
  const [messages, setMessages] = useState<
    Array<{ role: "assistant" | "user"; text: string; links?: AssistantAnswer["links"] }>
  >([{ role: "assistant", text: starterMessages[0].message, links: starterMessages[0].links }]);
  const [query, setQuery] = useState("");
  const [isPending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    const nextQuery = String(formData.get("query") || "").trim();
    if (!nextQuery) {
      return;
    }

    setMessages((current) => [...current, { role: "user", text: nextQuery }]);
    setQuery("");

    startTransition(async () => {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ query: nextQuery })
      });

      const data = (await response.json()) as AssistantAnswer;
      const detail = data.mode === "openai" ? "AI-assisted answer using site context" : "Rules-based site answer";
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          text: `${data.message}\n\n${detail}`,
          links: data.links
        }
      ]);
    });
  }

  return (
    <div className="panel stack">
      <div className="stack">
        <div className="kicker">Public assistant</div>
        <h2>Website-aware AI help desk</h2>
        <p>
          This assistant can answer common RTK questions, link to the right page, and hand a user into the intake form when the request should become a case.
        </p>
      </div>

      <div className="message-list">
        {messages.map((message, index) => (
          <div className={`message ${message.role}`} key={`${message.role}-${index}`}>
            <strong>{message.role === "assistant" ? "Assistant" : "Visitor"}</strong>
            {message.text.split("\n").map((line) => (
              <p key={line}>{line}</p>
            ))}
            {message.links ? (
              <div className="chip-row">
                {message.links.map((link) => (
                  <a className="chip" href={link.href} key={link.href}>
                    {link.label}
                  </a>
                ))}
              </div>
            ) : null}
          </div>
        ))}
      </div>

      <form action={onSubmit} className="stack">
        <label className="label">
          Ask the assistant
          <textarea
            className="textarea"
            name="query"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Example: How do I request police incident reports from 2025?"
            value={query}
          />
        </label>
        <div className="actions">
          <button className="btn" disabled={isPending} type="submit">
            {isPending ? "Searching..." : "Send question"}
          </button>
          <a className="btn-secondary" href="/requests/new">
            Open intake form
          </a>
        </div>
      </form>
    </div>
  );
}
