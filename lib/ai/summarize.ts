import { ai } from "./gemini-client";
import { buildSummaryPrompt, SUMMARY_RESPONSE_SCHEMA } from "./prompts";
import type { SummaryResult } from "@/lib/types";

export async function generateSummary(text: string, fileName: string): Promise<SummaryResult> {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: buildSummaryPrompt(text, fileName),
    config: {
      responseMimeType: "application/json",
      responseSchema: SUMMARY_RESPONSE_SCHEMA as any,
    },
  });
  
  if (!response.text) {
    throw new Error("No text returned from Gemini API");
  }

  const parsed = JSON.parse(response.text);
  
  if (!parsed.shortSummary || !parsed.mediumSummary || !parsed.longSummary || !parsed.keyPoints || !parsed.improvementSuggestions) {
     throw new Error("Invalid response format from Gemini API");
  }

  return parsed as SummaryResult;
}
