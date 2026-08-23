import { NextResponse } from "next/server";
import { getSessionId } from "@/lib/session";
import { insertDocument, getDocumentsBySession } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const sessionId = await getSessionId();
    const body = await req.json();

    const {
      fileName,
      fileSize,
      mimeType,
      blobUrl,
      extractionMethod,
      pageCount,
      wordCount,
      charCount,
      ocrConfidence,
      shortSummary,
      mediumSummary,
      longSummary,
      keyPoints,
      improvementSuggestions
    } = body;

    if (!fileName || !blobUrl || !shortSummary) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const id = await insertDocument({
      session_id: sessionId,
      file_name: fileName,
      file_size: fileSize || 0,
      mime_type: mimeType || "application/octet-stream",
      blob_url: blobUrl,
      extraction_method: extractionMethod || "unknown",
      page_count: pageCount || null,
      word_count: wordCount || null,
      char_count: charCount || null,
      ocr_confidence: ocrConfidence || null,
      short_summary: shortSummary,
      medium_summary: mediumSummary,
      long_summary: longSummary,
      key_points: keyPoints,
      improvement_suggestions: improvementSuggestions
    });

    return NextResponse.json({ success: true, documentId: id });
  } catch (error) {
    console.error("Failed to save document:", error);
    return NextResponse.json({ error: "Failed to save document to history" }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const sessionId = await getSessionId();
    
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "20", 10);
    const offset = parseInt(searchParams.get("offset") || "0", 10);

    const documents = await getDocumentsBySession(sessionId, limit, offset);
    
    return NextResponse.json({ documents });
  } catch (error) {
    console.error("Failed to fetch history:", error);
    return NextResponse.json({ error: "Failed to fetch document history" }, { status: 500 });
  }
}
