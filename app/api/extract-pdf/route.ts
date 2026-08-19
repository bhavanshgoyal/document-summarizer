import { extractText, getDocumentProxy } from "unpdf";

export async function POST(req: Request) {
  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  if (!file) return Response.json({ error: "no_file" }, { status: 400 });

  const buffer = new Uint8Array(await file.arrayBuffer());
  try {
    const pdf = await getDocumentProxy(buffer);
    const { text, totalPages } = await extractText(pdf, { mergePages: true });
    
    if (!text || text.trim().length < 10) {
      // No embedded text layer — this is NOT necessarily a dead end. The client
      // treats this as a trigger for the pdf-ocr-fallback (3c), not a terminal
      // error, so pageCount is returned here too.
      return Response.json({ code: "pdf_no_text_found", pageCount: totalPages }, { status: 422 });
    }
    
    return Response.json({ text, pageCount: totalPages, method: "pdf-parse" });
  } catch (e) {
    return Response.json({ code: "pdf_parse_failed" }, { status: 500 });
  }
}
