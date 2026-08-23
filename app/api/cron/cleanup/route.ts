import { NextResponse } from "next/server";
import { sql } from "@vercel/postgres";
import { del } from "@vercel/blob";

export async function GET(req: Request) {
  try {
    // 1. Find all documents older than 30 days
    const result = await sql`
      SELECT id, blob_url 
      FROM documents 
      WHERE created_at < NOW() - INTERVAL '30 days'
      LIMIT 100;
    `;

    const oldDocs = result.rows;

    if (oldDocs.length === 0) {
      return NextResponse.json({ message: "No old documents to clean up." });
    }

    let deletedCount = 0;
    let failedCount = 0;

    // 2. Delete them one by one (blob then DB)
    for (const doc of oldDocs) {
      try {
        if (doc.blob_url) {
          await del(doc.blob_url);
        }
        
        await sql`DELETE FROM documents WHERE id = ${doc.id}`;
        deletedCount++;
      } catch (err) {
        console.error(`Failed to clean up doc ${doc.id}:`, err);
        failedCount++;
      }
    }

    return NextResponse.json({ 
      success: true, 
      cleaned: deletedCount,
      failed: failedCount
    });

  } catch (error) {
    console.error("Cleanup cron failed:", error);
    return NextResponse.json({ error: "Cron failed" }, { status: 500 });
  }
}
