import { NextResponse } from "next/server";
import { getDocumentById, deleteDocument } from "@/lib/db";
import { getSessionId } from "@/lib/session";
import { del } from "@vercel/blob";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const document = await getDocumentById(id);

    if (!document) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    // NOTE: Intentionally public (unlisted). No session_id check here.
    return NextResponse.json({ document });
  } catch (error) {
    console.error("Failed to fetch document:", error);
    return NextResponse.json({ error: "Failed to fetch document" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const sessionId = await getSessionId();

    // 1. Fetch to get the blob URL
    const document = await getDocumentById(id);
    
    if (!document) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    if (document.session_id !== sessionId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // 2. Delete the blob
    if (document.blob_url) {
      try {
        await del(document.blob_url);
      } catch (blobErr) {
        console.error("Failed to delete blob, continuing with DB deletion:", blobErr);
      }
    }

    // 3. Delete the DB row
    const deleted = await deleteDocument(id, sessionId);
    
    if (!deleted) {
      return NextResponse.json({ error: "Failed to delete from DB" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete document:", error);
    return NextResponse.json({ error: "Failed to delete document" }, { status: 500 });
  }
}
