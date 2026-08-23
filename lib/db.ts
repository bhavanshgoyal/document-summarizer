import { sql } from "@vercel/postgres";

export interface DocumentRow {
  id: string;
  session_id: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  blob_url: string;
  extraction_method: string;
  page_count: number | null;
  word_count: number | null;
  char_count: number | null;
  ocr_confidence: number | null;
  short_summary: string;
  medium_summary: string;
  long_summary: string;
  key_points: any;
  improvement_suggestions: any;
  created_at: Date;
}

export async function insertDocument(doc: Omit<DocumentRow, "id" | "created_at">): Promise<string> {
  const result = await sql`
    INSERT INTO documents (
      session_id, file_name, file_size, mime_type, blob_url,
      extraction_method, page_count, word_count, char_count, ocr_confidence,
      short_summary, medium_summary, long_summary, key_points, improvement_suggestions
    )
    VALUES (
      ${doc.session_id}, ${doc.file_name}, ${doc.file_size}, ${doc.mime_type}, ${doc.blob_url},
      ${doc.extraction_method}, ${doc.page_count}, ${doc.word_count}, ${doc.char_count}, ${doc.ocr_confidence},
      ${doc.short_summary}, ${doc.medium_summary}, ${doc.long_summary}, ${JSON.stringify(doc.key_points)}, ${JSON.stringify(doc.improvement_suggestions)}
    )
    RETURNING id;
  `;
  return result.rows[0].id;
}

export async function getDocumentsBySession(sessionId: string, limit = 20, offset = 0): Promise<DocumentRow[]> {
  const result = await sql<DocumentRow>`
    SELECT * FROM documents
    WHERE session_id = ${sessionId}
    ORDER BY created_at DESC
    LIMIT ${limit} OFFSET ${offset};
  `;
  return result.rows;
}

export async function getDocumentById(id: string): Promise<DocumentRow | null> {
  const result = await sql<DocumentRow>`
    SELECT * FROM documents
    WHERE id = ${id}
    LIMIT 1;
  `;
  return result.rows[0] || null;
}

export async function deleteDocument(id: string, sessionId: string): Promise<boolean> {
  const result = await sql`
    DELETE FROM documents
    WHERE id = ${id} AND session_id = ${sessionId}
    RETURNING id;
  `;
  return result.rowCount ? result.rowCount > 0 : false;
}
