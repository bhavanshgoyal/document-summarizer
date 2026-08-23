import { extractImageText } from "./extract-image-ocr";
import { MAX_OCR_FALLBACK_PAGES, type ExtractionResult, type AppError } from "@/lib/types";

export async function extractPdfViaOcrFallback(
  file: File,
  totalPages: number,
  onProgress: (pct: number) => void // aggregated 0-100 across all pages
): Promise<ExtractionResult> {
  // Dynamically import pdfjs-dist to avoid DOMMatrix error during SSR
  const { getDocument, GlobalWorkerOptions } = await import("pdfjs-dist");
  GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const pagesToRun = Math.min(totalPages, MAX_OCR_FALLBACK_PAGES);
  const buffer = await file.arrayBuffer();
  
  let pdf;
  try {
    pdf = await getDocument({ data: buffer }).promise;
  } catch (error) {
    throw {
      stage: "extracting",
      code: "pdf_ocr_fallback_failed",
      message: "Could not render the PDF pages for OCR (it may be encrypted or corrupted).",
      retryable: false
    } satisfies Partial<AppError>;
  }

  const pageTexts: string[] = [];
  let confidenceSum = 0;

  for (let pageNum = 1; pageNum <= pagesToRun; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 2 }); // 2x scale = meaningfully better OCR accuracy than 1x
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext("2d")!;
    await page.render({ canvasContext: ctx, canvas, viewport }).promise;

    const blob: Blob = await new Promise((resolve) =>
      canvas.toBlob((b) => resolve(b!), "image/png")
    );
    const pageFile = new File([blob], `page-${pageNum}.png`, { type: "image/png" });

    const pageResult = await extractImageText(pageFile, (pagePct) => {
      // weight this page's progress into the overall aggregate
      const overall = ((pageNum - 1) / pagesToRun) * 100 + pagePct / pagesToRun;
      onProgress(Math.round(overall));
    });

    pageTexts.push(`--- Page ${pageNum} ---\n${pageResult.text}`);
    confidenceSum += pageResult.ocrConfidence ?? 0;
  }

  const text = pageTexts.join("\n\n");
  if (!text || text.trim().length < 5) {
    throw { 
      stage: "extracting",
      code: "ocr_no_text_found",
      message: "Could not read any text from the scanned PDF pages.",
      retryable: false
    } satisfies Partial<AppError>;
  }

  return {
    text,
    method: "pdf-ocr-fallback",
    pageCount: totalPages,
    ocrConfidence: Math.round(confidenceSum / pagesToRun),
    charCount: text.length,
    wordCount: text.trim().split(/\s+/).length,
    ...(pagesToRun < totalPages && {
      truncated: { pagesAnalyzed: pagesToRun, pagesTotal: totalPages },
    }),
  };
}
