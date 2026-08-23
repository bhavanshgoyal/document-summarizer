# Document Summary Assistant

An intelligent web application that takes any uploaded document — including native PDFs, photographed images, and scanned PDFs without a text layer — and instantly extracts its text to produce actionable, multi-length AI summaries and key insights.

## Features

1. **Multi-length smart summaries:** Choose between Short, Medium, or Long summaries generated together and switched instantly without re-fetching.
2. **Key points & main ideas:** Extracted bullet points and factual claims.
3. **Improvement suggestions:** Actionable feedback on the content, structure, and clarity of the uploaded document.
4. **Resilient Text Extraction:** 
   - Native PDFs are parsed instantly in the browser using `unpdf`.
   - Images are processed in the browser using WebAssembly OCR (`tesseract.js`) with live progress.
   - **Scanned PDFs with no text layer** are automatically detected. They are transparently rasterized into images and piped through the OCR engine, ensuring no document is left unreadable.

## Tech Stack

| Layer | Choice | Why |
|---|---|---|
| **Framework** | Next.js (App Router), TypeScript | Standard modern React scaffolding with powerful serverless Route Handlers. |
| **Styling** | Tailwind CSS v4, shadcn/ui | Beautiful, responsive, utility-first design utilizing OKLCH color tokens for vivid, accessible contrasts. |
| **PDF Extraction** | `unpdf` (client-side) | Wraps pdf.js for browser environments. Runs entirely in the browser so no file data ever touches the server. |
| **OCR (Images/Scans)** | `tesseract.js` + `pdfjs-dist` | Runs entirely client-side in a Web Worker, providing real-time progress callbacks and zero backend compute cost. |
| **Summarization** | Google Gemini API (`gemini-3.6-flash`) | Large context window, structured JSON output mode. Called once per document. |
| **Themes** | Light, Dark, Eye Care | Three themes with animated circular-reveal transitions via the View Transitions API. |

## Architecture

```
Browser                                          Vercel
┌──────────────────────────────────┐    ┌───────────────────┐
│  File selected (PDF/Image)       │    │                   │
│         │                        │    │  /api/summarize   │
│         ▼                        │    │  (receives text   │
│  PDF? ──► unpdf (client-side)    │    │   string only,    │
│  Image? ► tesseract.js (client)  │    │   calls Gemini)   │
│  Scanned PDF? ► pdfjs + OCR     │    │                   │
│         │                        │    └───────┬───────────┘
│         ▼                        │            │
│  Extracted text string ──────────┼──► POST ───┘
│         │                        │
│         ▼                        │
│  Display results in tabs         │
└──────────────────────────────────┘
```

All file I/O stays in the browser. Only a small text string (~60 KB max) ever reaches Vercel.

## Running Locally

1. Clone the repository:
   ```bash
   git clone https://github.com/YOUR_USERNAME/document-summarizer.git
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

## Deploy to Vercel

1. Push this repo to GitHub.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Set the `GEMINI_API_KEY` environment variable in Project Settings → Environment Variables.
4. Deploy. That's it — no database, no blob storage, no extra add-ons needed for the base app.

## Known Limitations

- **File Size:** Uploads are capped at 15 MB (browser-side limit).
- **Language:** OCR is currently configured for English (`eng`) only.
- **Scanned PDF Cap:** The OCR fallback for scanned PDFs is capped at the first 20 pages to prevent hanging the browser. If a document exceeds this, it will summarize based on those first 20 pages.

## Approach Write-up

When building the Document Summary Assistant, I chose a decoupled **extract-then-summarize** pipeline. Rather than passing raw bytes directly to a vision model (which can be slow, expensive, and opaque), the app extracts the text explicitly and displays it to the user for verification. 

A critical architectural decision was pushing **all extraction entirely to the client side**. PDF parsing runs via `unpdf` in the browser, and OCR runs via `tesseract.js` in a Web Worker. This means zero backend compute cost, no serverless function timeouts, no payload-size limits on Vercel — and real-time progress callbacks for a polished loading UI. Furthermore, treating scanned PDFs with missing text layers not as an error, but as an automatic trigger to rasterize (`pdfjs-dist`) and OCR those pages, elevates the tool from a fragile script to a resilient product. 

Finally, by using Gemini's structured JSON output mode, the app generates the short, medium, long, and analytical insights in a single LLM call. This drastically reduces latency and API costs while allowing the user to seamlessly toggle between summary lengths on the client without spinner fatigue.
