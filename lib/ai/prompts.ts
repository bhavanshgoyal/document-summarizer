export const SUMMARY_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    shortSummary: { type: "string", description: "1-2 sentence overview of the document's primary premise." },
    mediumSummary: { type: "string", description: "1-2 paragraph breakdown of the core sections and arguments." },
    longSummary: { type: "string", description: "Comprehensive multi-paragraph synthesis covering detailed information across the whole document." },
    keyPoints: { 
      type: "array", 
      items: { type: "string" },
      description: "List of the most important takeaways or factual claims." 
    },
    improvementSuggestions: { 
      type: "array", 
      items: { type: "string" },
      description: "Actionable feedback on the content, structure, or clarity of the document itself." 
    }
  },
  required: ["shortSummary", "mediumSummary", "longSummary", "keyPoints", "improvementSuggestions"],
};

export function buildSummaryPrompt(extractedText: string, fileName: string) {
  return `You are a precise document-analysis assistant. Analyze the following document ` +
    `(source file: "${fileName}") and produce a structured summary strictly matching the ` +
    `provided response schema.\n\n` +
    `Rules:\n` +
    `- Base every claim ONLY on the text below; never invent facts not present in it.\n` +
    `- shortSummary, mediumSummary, and longSummary must be genuinely different in depth, ` +
    `not the same text truncated.\n` +
    `- keyPoints must be concrete and specific to this document, not generic statements.\n` +
    `- improvementSuggestions must be actionable feedback on the document's content/structure/` +
    `clarity — e.g. "Section 3 lacks supporting data for its main claim" — not comments about ` +
    `formatting artifacts from OCR/parsing.\n\n` +
    `DOCUMENT TEXT:\n"""\n${extractedText}\n"""`;
}
