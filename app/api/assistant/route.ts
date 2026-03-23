import { NextRequest, NextResponse } from "next/server";
import { generateAssistantAnswerWithOpenAI } from "@/lib/openai";
import { buildAssistantAnswer } from "@/lib/site-search";

export async function POST(request: NextRequest) {
  const body = (await request.json()) as { query?: string };
  const query = body.query?.trim();

  if (!query) {
    return NextResponse.json(
      {
        message: "Please enter a question.",
        links: []
      },
      { status: 400 }
    );
  }

  const openAIAnswer = await generateAssistantAnswerWithOpenAI(query);

  return NextResponse.json(openAIAnswer ?? buildAssistantAnswer(query));
}
