import OpenAI from "openai";
import { searchSiteContent } from "@/lib/site-search";
import type { AssistantAnswer } from "@/lib/types";

export function getOpenAIClient() {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return null;
  }

  return new OpenAI({ apiKey });
}

export const openAIImplementationNotes = {
  endpoint: "Responses API",
  recommendedModel: "Set OPENAI_MODEL in the environment for your chosen production model",
  lowerCostModel: "Use a cheaper model through OPENAI_MODEL for public traffic",
  embeddingsModel: "text-embedding-3-large"
} as const;

export async function generateAssistantAnswerWithOpenAI(query: string): Promise<AssistantAnswer | null> {
  const client = getOpenAIClient();

  if (!client) {
    return null;
  }

  const docs = searchSiteContent(query);
  const context = docs.length
    ? docs.map((doc) => `Title: ${doc.title}\nURL: ${doc.href}\nSummary: ${doc.summary}`).join("\n\n")
    : "No strong site matches were found.";

  try {
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      input: [
        {
          role: "system",
          content:
            "You are a municipal Right-to-Know website assistant. Answer using the provided website context first. Keep answers concise, practical, and public-safe. If the user appears ready to file a records request, mention the intake form."
        },
        {
          role: "user",
          content: `Visitor question:\n${query}\n\nAvailable website context:\n${context}`
        }
      ]
    });

    return {
      message: response.output_text || "I reviewed the available policy context and can help you continue in the intake form if needed.",
      links: docs.map((doc) => ({ label: doc.title, href: doc.href })),
      citations: docs.map((doc) => doc.href),
      mode: "openai",
      suggestedAction: query.toLowerCase().includes("request") ? "open_form" : "none"
    };
  } catch {
    return null;
  }
}
