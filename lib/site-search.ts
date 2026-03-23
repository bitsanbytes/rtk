import { siteDocuments } from "@/lib/mock-data";
import type { AssistantAnswer, SiteDocument } from "@/lib/types";

function scoreDocument(query: string, doc: SiteDocument) {
  const lowerQuery = query.toLowerCase();
  const haystack = `${doc.title} ${doc.summary} ${doc.keywords.join(" ")}`.toLowerCase();

  return lowerQuery
    .split(/\s+/)
    .filter(Boolean)
    .reduce((score, token) => (haystack.includes(token) ? score + 1 : score), 0);
}

export function searchSiteContent(query: string) {
  return siteDocuments
    .map((doc) => ({ doc, score: scoreDocument(query, doc) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((entry) => entry.doc);
}

export function buildAssistantAnswer(query: string): AssistantAnswer {
  const docs = searchSiteContent(query);
  const lowerQuery = query.toLowerCase();

  if (lowerQuery.includes("submit") || lowerQuery.includes("request") || lowerQuery.includes("form")) {
    return {
      message:
        "I can help you start a Right-to-Know request. The intake form captures requester details, the records sought, date ranges, department, and supporting uploads.",
      links: [
        { label: "Open request form", href: "/requests/new" },
        { label: "Read RTK rules", href: "/policy/right-to-know" }
      ],
      mode: "fallback",
      citations: ["/requests/new", "/policy/right-to-know"],
      suggestedAction: "open_form"
    };
  }

  if (docs.length > 0) {
    return {
      message: `I found ${docs.length} relevant page${docs.length === 1 ? "" : "s"} that may answer that.`,
      links: docs.map((doc) => ({ label: doc.title, href: doc.href })),
      mode: "fallback",
      citations: docs.map((doc) => doc.href),
      suggestedAction: "none"
    };
  }

  return {
    message:
      "I could not find a strong content match yet, but I can still help route the request or open the intake form so your team can review it.",
    links: [
      { label: "Start a request", href: "/requests/new" },
      { label: "View workflow queue", href: "/staff/dashboard" }
    ],
    mode: "fallback",
    citations: ["/requests/new", "/staff/dashboard"],
    suggestedAction: "route_request"
  };
}
