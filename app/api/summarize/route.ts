import { generateSummary } from "@/lib/ai/summarize";

export async function POST(req: Request) {
  try {
    const { text, fileName } = await req.json();

    if (!text || typeof text !== "string") {
      return Response.json({ code: "ai_invalid_response", error: "Missing or invalid text" }, { status: 400 });
    }

    // truncate text to a safe input ceiling (e.g. first ~60,000 characters)
    const truncatedText = text.slice(0, 60000);

    const summaryResult = await generateSummary(truncatedText, fileName || "document");

    return Response.json(summaryResult);
  } catch (error: any) {
    console.error("Summarization error:", error);
    
    // Distinguish between bad responses and network/API failures
    if (error.message === "Invalid response format from Gemini API") {
      return Response.json({ code: "ai_invalid_response" }, { status: 500 });
    }
    
    return Response.json({ code: "ai_request_failed" }, { status: 502 });
  }
}
