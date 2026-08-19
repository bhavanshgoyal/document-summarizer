# Document Summary Assistant

An intelligent web application that takes any uploaded document — including native PDFs, photographed images, and scanned PDFs without a text layer — and instantly extracts its text to produce actionable, multi-length AI summaries and key insights.

**Live Demo:** [Deploying to Vercel...]
**GitHub Repository:** [Your Repo URL]

## Features

1. **Multi-length smart summaries:** Choose between Short, Medium, or Long summaries generated together and switched instantly without re-fetching.
2. **Key points & main ideas:** Extracted bullet points and factual claims.
3. **Improvement suggestions:** Actionable feedback on the content, structure, and clarity of the uploaded document.
4. **Resilient Text Extraction:** 
   - Native PDFs are parsed instantly on the server.
   - Images are processed in the browser using WebAssembly OCR (`tesseract.js`) with live progress.
   - **Scanned PDFs with no text layer** are automatically detected. They are transparently rasterized into images and piped through the OCR engine, ensuring no document is left unreadable.

## Tech Stack

| Layer | Choice | Why |
|---|---|---|
| **Framework** | Next.js 15 (App Router), TypeScript | Standard modern React scaffolding with powerful serverless Route Handlers. |
| **Styling** | Tailwind CSS v4, shadcn/ui | Beautiful, responsive, utility-first design utilizing OKLCH color tokens for vivid, accessible contrasts. |
| **PDF Extraction** | `unpdf` | Wraps pdf.js for serverless environments, avoiding filesystem-path bugs common with `pdf-parse` on Vercel. |
| **OCR (Images/Scans)** | `tesseract.js` + `pdfjs-dist` | Runs entirely client-side in a Web Worker to avoid serverless function timeouts and size limits, providing a native progress callback for UX. |
| **Summarization** | Google Gemini API (`gemini-2.5-flash`) | Best-in-class free tier with a large context window. Called exactly once per document with a structured JSON prompt schema. |

## Architecture

1. **Upload:** User drops a PDF or image into the `react-dropzone`.
2. **Extraction (`hooks/use-document-pipeline.ts`):** 
   - If image: Client-side OCR via `tesseract.js`.
   - If PDF: Server-side `unpdf` parsing. 
   - *Fallback:* If `unpdf` finds a PDF but no text, it seamlessly triggers `pdfjs-dist` to render pages to canvases and pipes them back into the client-side OCR engine.
3. **Summarization:** The extracted text is sent to the `/api/summarize` Route Handler, which uses `@google/genai` to enforce a strict JSON output schema containing the summaries and suggestions.
4. **Results UI:** Data is populated into a beautiful tabbed interface with zero loading jank on toggles.

## Running Locally

1. Clone the repository:
   ```bash
   git clone [Your Repo URL]
   cd document-summarizer
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env.local` file in the root directory and add your Google Gemini API key:
   ```env
   GEMINI_API_KEY=your_key_from_ai.google.dev
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Known Limitations

- **File Size:** Uploads are capped at 15MB.
- **Language:** OCR is currently configured for English (`eng`) only.
- **Scanned PDF Cap:** The OCR fallback for scanned PDFs is capped at the first 20 pages to prevent hanging the browser. If a document exceeds this, it will summarize based on those first 20 pages.

## Approach Write-up

When building the Document Summary Assistant, I chose a decoupled **extract-then-summarize** pipeline. Rather than passing raw bytes directly to a vision model (which can be slow, expensive, and opaque), the app extracts the text explicitly and displays it to the user for verification. 

A critical architectural decision was pushing OCR entirely to the client side. While native PDF parsing runs efficiently in a Next.js API route using `unpdf`, running OCR on a serverless function risks cold-start delays, wasm-binary size limits, and hard timeouts. By leveraging `tesseract.js` in a browser Web Worker, we achieve zero backend compute cost and get real-time progress callbacks for a polished loading UI. Furthermore, treating scanned PDFs with missing text layers not as an error, but as an automatic trigger to rasterize (`pdfjs-dist`) and OCR those pages, elevates the tool from a fragile script to a resilient product. 

Finally, by using Gemini's structured JSON output mode, the app generates the short, medium, long, and analytical insights in a single LLM call. This drastically reduces latency and API costs while allowing the user to seamlessly toggle between summary lengths on the client without spinner fatigue.
