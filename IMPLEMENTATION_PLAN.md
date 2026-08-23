# Document Summary Assistant — Implementation Plan

**Status:** Ready to build. Edit any phase independently — phases are decoupled so scope can shift without rewriting the rest of this document.
**Target:** Take the technical-assessment brief (`Copy of Document Summary Assistant- Assignment 3.pdf`), the provided design tokens (`sample-design.css`) and layout scaffold (`layout.tsx`), and turn them into a working, deployed Next.js app in roughly one focused build session.
**Time budget note:** summed phase estimates now run **~9 hours**, over the brief's stated 8-hour cap — the overage is entirely Phase 3c (scanned-PDF-without-text-layer fallback, ≈45 min), which was promoted from "documented limitation" to core scope because erroring out on scanned PDFs (contracts, medical records, older scans — a large share of real-world documents) undermines the tool's basic job, not just an edge case. If the 8-hour cap is hard, see the revised §8 cut list for how to shrink 3c back down rather than cutting it outright.

---

## 0. What we're building (restated from the brief)

An app that takes an uploaded **PDF or image (scanned document)** and produces:

1. **Multi-length smart summaries** — Short / Medium / Long, generated together, switchable without a re-fetch.
2. **Key points & main ideas** — bullet/callout list extracted from the parsed text.
3. **Improvement suggestions** — actionable feedback on the *content* of the uploaded document (not on the app).
4. **Extracted source text** — the raw PDF-parsed or OCR'd text, shown to the user for verification.

Non-functional requirements from the brief: drag-and-drop + file-picker upload, mobile-responsive UI, basic error handling, visible loading states, clean production-quality code, simple docs, deployed on Vercel/Netlify/Heroku.

---

## 1. Competitive landscape (inspiration, gathered from the provided "similar existing sites" doc + a web sweep)

Use these to steal *interaction patterns*, not visuals (our visuals are fixed by `sample-design.css`).

| Product | What to borrow |
|---|---|
| **[Smallpdf AI PDF Summarizer](https://smallpdf.com/pdf-summarizer)** | Single drop-zone hero, "no signup" free flow, handles scanned PDFs via built-in OCR — mirrors our upload → extract → summarize pipeline. |
| **[Sharly AI](https://sharly.ai/ai-summarizer)** | Multi-format support (PDF, docx, scanned PDF via OCR), Next.js-based stack per the site's own tech notes — validates our framework choice. |
| **ChatPDF** | Chat-first UI, but its "2 free docs/day" tier shows the value of keeping the pipeline cheap (one LLM call per doc, like we plan). |
| **[Lumin PDF Summarizer](https://www.luminpdf.com/pdf-editor/pdf-summarizer)** | OCR-first normalization step before summarization — confirms extract-then-summarize as the right order, not summarize-from-raw-bytes. |
| **Ask My PDF (Streamlit/GPT-3 RALM+HyDE)** | Good example of a minimal, single-purpose "upload → ask/summarize" tool built fast with a thin stack — same spirit as our 8-hour budget. |
| **PDF Summarizer Chatbot (LLaMa2 + Streamlit)** | Explicitly lists "OCR for scanned PDFs" and "customizable summary length" as *future* enhancements — i.e. exactly our Feature #1 and #3, done from day one here. |
| **AI Media Studio (multi-modal local pipeline)** | Its "layered extraction with fallback chains" and "honesty layer" (never claim a fallback worked when it didn't) is the right mental model for our error handling in Phase 6 — surface *which* extraction path actually ran. |
| **Firecrawl PDF parsing** | Confirms OCR + table/formatting preservation is the industry-standard bar for "PDF parsing while maintaining formatting." |
| **[IMABI](https://imabi.org/)** | Not a document tool, but its theme toggle (via the `Darkmode.js` library) is the reference for our light/dark **transition**: a circle expands outward from the toggle button over 0.5s, wiping the new theme across the screen — used in Phase 1 instead of a flat instant swap. See the dedicated note below §3. |

**Design takeaway:** every competitor converges on the same shape — drop zone → progress indicator → tabbed/sectioned output (summary / key points / source). Our design tokens (see §3) already fit that shape; no need to invent new layout patterns.

---

## 2. Tech stack decision (and why)

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js 15, App Router, TypeScript** | `layout.tsx` provided is already App Router + `next/font` (Inter/Georgia/JetBrains Mono) — build on top of it, don't replace it. |
| Styling | **Tailwind CSS v4** (CSS-first config) | `sample-design.css` already uses `@import "tailwindcss"`, `@theme inline`, and OKLCH tokens — this is a Tailwind v4 + shadcn "new-york" style theme. Treat it as the final `app/globals.css`. |
| Components | **shadcn/ui** (Radix primitives) | The token names (`--card`, `--popover`, `--sidebar-*`, `--chart-*`) are shadcn's exact convention — the CLI will slot in cleanly without touching the theme. |
| Upload UI | **react-dropzone** | De-facto standard, handles drag state + file-type/size filtering with minimal code. |
| PDF text extraction | **`unpdf`** (server-side, in a Next.js Route Handler) | Wraps pdf.js for Node/serverless without the filesystem-path bugs `pdf-parse` has on Vercel. Extracts per-page text so paragraph/page structure ("maintaining formatting") is preservable. |
| OCR (images) | **`tesseract.js`**, run **client-side** in a Web Worker | Avoids serverless function size/time limits and cold-start wasm downloads on every request; gives us a native `progress` callback for the required loading-state UX. Runs entirely in the browser — zero backend cost. |
| Scanned-PDF fallback | **`pdfjs-dist`** (client-side, page → `<canvas>` rasterization) feeding the *same* `tesseract.js` OCR path used for images | A large share of real-world PDFs (contracts, medical records, older scans) have no embedded text layer at all — computationally they're images wearing a `.pdf` extension. Server-side `unpdf` extraction returning empty text silently triggers this fallback instead of erroring out on the user. See Phase 3c. |
| Summarization | **Google Gemini API**, `@google/genai` SDK, model `gemini-2.5-flash` | Best free tier available (generous daily quota, no credit card, per the "technical freedom / free tier" clause). Called **once per document** with a single structured-JSON prompt that returns short+medium+long summaries, key points, and suggestions together — minimizes calls, avoids re-fetching when the user toggles summary length. |
| Hosting | **Vercel** | Native Next.js support, zero-config deploys, generous free tier — matches the brief's suggestion directly. |
| State | React state + one custom hook (`useDocumentPipeline`), **no external state library** | Single-page, single-document flow — Redux/Zustand would be over-engineering for this scope. |

**Explicitly rejected:** a Python/Tesseract-binary backend (adds a second runtime + deployment target for no benefit over `tesseract.js`); `pdf-parse` (known to break on serverless because of a debug code path that reads a local test PDF at import time); chat/Q&A features (out of scope — the brief asks for summaries, not a chatbot).

---

## 3. Design system notes (read `sample-design.css` and `layout.tsx` as source of truth — do not redesign)

- **Fonts**: `--font-sans` (Inter, loaded via `next/font/google`, for all UI chrome — nav, buttons, labels), `--font-serif` (Georgia, **use this for the extracted-document-text viewer** — it reads like a document/manuscript and visually differentiates "your content" from "app UI"; note Georgia is *not* loaded via `next/font` — see the Phase 0 note — it resolves from the raw `--font-serif: Georgia, serif;` value in `sample-design.css` and depends on the OS having Georgia installed), `--font-mono` (JetBrains Mono, loaded via `next/font/google`, **use this for metadata**: word count, page count, file size, OCR confidence %, timestamps).
- **Color tokens** (`app/globals.css` = the provided `sample-design.css`, copy verbatim): `--primary` is a vivid lime-green (`oklch(0.8871 0.2122 128.5041)`) — use for the primary CTA ("Upload & Summarize" / "Generate"), active tab indicator, and success states. `--accent` is a soft mint — use for key-point badges/callouts. `--secondary` is dark slate — use for secondary buttons (e.g. "Copy text", "Download"). `--destructive` (red) is reserved for error states only.
- **Radius is large** (`--radius: 1rem`, cards go up to `1.25rem` via `--radius-xl`) — every card, button, and input should read as soft/rounded, matching the "modern SaaS" competitor look from §1.
- **Shadows are soft and already defined** (`--shadow-sm` … `--shadow-2xl`) — use `shadow-sm`/`shadow-md` Tailwind-mapped utilities for cards, nothing heavier.
- **Dark mode is fully defined** (`.dark` block) — ship a theme toggle (`class="dark"` on `<html>`, persisted to `localStorage`); do not skip this, the tokens already support it for free. **The toggle itself animates as a circular reveal, not an instant swap or plain crossfade — see below.**
- Do **not** invent new colors. If a new semantic color is needed (e.g. "processing" state), derive it from `--chart-*` tokens which are already in the palette.

### 3a. Theme-toggle transition (inspired by [imabi.org](https://imabi.org/)'s `Darkmode.js`-powered toggle)

Reverse-engineered from imabi.org's shipped config: its toggle button expands a **circle outward from the button itself**, growing over `0.5s`, sweeping the new theme across the viewport as it grows — not a color fade. It also has a separate, unrelated anti-flicker trick for page *load* (hide the page behind a black overlay for one frame if the saved preference is dark, so it doesn't flash light-then-dark before JS runs).

We reproduce the same visual effect with the native **View Transitions API** instead of pulling in a third-party JS library — same result, ~15 lines of code, zero dependencies, and it degrades to an instant swap automatically in browsers that don't support it (no separate fallback branch needed beyond a feature check).

`components/layout/theme-toggle.tsx`:
```tsx
"use client";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("theme");
    const dark = saved === "dark";
    setIsDark(dark);
    document.documentElement.classList.toggle("dark", dark);
  }, []);

  function toggleTheme(e: React.MouseEvent<HTMLButtonElement>) {
    const next = !isDark;
    // Use the BUTTON's geometric center, not the raw click point (e.clientX/Y).
    // Click coordinates drift depending on exactly where inside the button you
    // click, which makes the circle origin look "near but not exact" — and a
    // keyboard-triggered toggle (Enter/Space) fires with clientX/Y = 0, which
    // would erupt from the viewport's top-left corner instead of the button.
    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const applyTheme = () => {
      document.documentElement.classList.toggle("dark", next);
      localStorage.setItem("theme", next ? "dark" : "light");
      setIsDark(next);
    };

    // Feature check — browsers without View Transitions just get an instant swap.
    if (!document.startViewTransition) {
      applyTheme();
      return;
    }

    const transition = document.startViewTransition(applyTheme);
    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 500,
          easing: "ease-in-out",
          pseudoElement: "::view-transition-new(root)",
        }
      );
    });
  }

  return (
    <button
      onClick={toggleTheme}
      aria-label="Toggle dark mode"
      className="rounded-full size-11 flex items-center justify-center bg-secondary text-secondary-foreground hover:opacity-90 transition-opacity"
    >
      {isDark ? "☀️" : "🌙"}
    </button>
  );
}
```

Two supporting pieces this depends on:
1. **Global CSS** (add to `app/globals.css`, appended after the `sample-design.css` content, not mixed into it) — disables the browser's *default* view-transition crossfade so only our clip-path circle animates:
   ```css
   ::view-transition-old(root),
   ::view-transition-new(root) {
     animation: none;
     mix-blend-mode: normal;
   }
   ```
2. **Anti-flicker on load** (the part of imabi's technique that's unrelated to the toggle animation, but still worth keeping) — a tiny inline script in `app/layout.tsx`'s `<head>`, running before first paint, so a returning dark-mode user never sees a light flash:
   ```tsx
   <head>
     <script
       dangerouslySetInnerHTML={{
         __html: `try{if(localStorage.getItem('theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}`,
       }}
     />
   </head>
   ```

**Browser support note:** View Transitions API works in Chromium-based browsers and current Safari; it's a progressive enhancement here, not a hard dependency — the `if (!document.startViewTransition)` branch means Firefox users (or anywhere it's unsupported) just get the plain instant swap with zero errors.

---

## 4. Application architecture

```
Browser                                   Server (Next.js Route Handlers, Node runtime)
────────                                  ─────────────────────────────────────────────
1. User drops/picks a file
2. Client-side validation (type/size)
3a. If PDF  ──────────────────────────►   /api/extract-pdf  (unpdf → plain text + page count)
        │                                        │
        │                          text found ◄──┤──► text empty/near-empty
        │                                                        │
        │                                                        ▼
        │                                   3c. FALLBACK, still client-side:
        │                                       pdfjs-dist renders each page
        │                                       (capped at 20) to a <canvas>,
        │                                       each canvas image is piped
        │                                       through the SAME OCR path as 3b,
        │                                       progress aggregated across pages
        │
3b. If image → tesseract.js in a
    Web Worker, IN-BROWSER, with
    progress callback (no network call)
4. Extracted text now held in client
   state, immediately rendered in the
   "Extracted Text" tab (verification),
   tagged with which method actually ran
   (pdf-parse / ocr / pdf-ocr-fallback)
5. Client sends { text, fileName } ────►   /api/summarize  (Gemini gemini-2.5-flash,
                                             one call, structured JSON response)
6. Response rendered into Summary /
   Key Points / Suggestions tabs
```

**Why this split:** PDF parsing is cheap and deterministic — fine server-side. OCR is comparatively heavy and benefits from showing live progress, which is far simpler client-side than over a streaming API route. Keeping OCR client-side also means the OCR path has **zero server cost and zero timeout risk** on Vercel's free tier. The scanned-PDF fallback (3c) reuses that same client-side OCR path rather than inventing a third pipeline — a server-side "no text found" response is just a trigger to re-run the existing image-OCR logic against rasterized pages instead of the original file.

**Why this matters (not just an edge case):** a scanned contract, medical record, or old research paper saved as a `.pdf` is, computationally, a sequence of images wrapped in a PDF container — it has no text layer at all. Users don't distinguish "text PDF" from "scanned PDF"; to them a PDF is a PDF. Treating the no-text-layer case as a hard error rather than an automatic OCR trigger would mean the tool fails outright on a large, ordinary slice of real-world uploads — so this fallback is core-path behavior, not a stretch goal (see the updated Open Decisions note in §9).

### Folder structure to create

```
app/
  layout.tsx                 (already exists — do not rewrite, only extend metadata/title)
  globals.css                (replace generated globals.css with sample-design.css content)
  page.tsx                   (main single-page app: upload + results)
  api/
    extract-pdf/route.ts     (POST: FormData file → { text, pageCount })
    summarize/route.ts       (POST: { text, fileName } → SummaryResult JSON)
components/
  ui/                        (shadcn-generated: button, card, tabs, badge, alert, skeleton, progress, separator, tooltip, sonner)
  upload/
    dropzone.tsx              (react-dropzone wrapper, drag state, file-type icons)
    file-preview-card.tsx     (shows selected file name/size/type + "remove" action)
  pipeline/
    stage-indicator.tsx       (Upload → Extract → Summarize step tracker)
  results/
    summary-panel.tsx         (short/medium/long toggle + rendered summary)
    key-points-list.tsx
    improvement-suggestions-list.tsx
    extracted-text-viewer.tsx (serif font, scrollable, "copy" button, page/word count in mono)
    results-tabs.tsx           (wraps the four panels above in shadcn Tabs)
  layout/
    header.tsx                 (app name/logo, renders <ThemeToggle />)
    theme-toggle.tsx            (circular-reveal dark mode toggle — code in §3a)
    footer.tsx
  shared/
    error-banner.tsx
    empty-state.tsx
lib/
  extraction/
    extract-pdf.ts             (server: wraps unpdf)
    extract-image-ocr.ts       (client: wraps tesseract.js, exposes progress via callback)
    extract-pdf-ocr-fallback.ts (client: pdfjs-dist renders pages to canvas, pipes each into extract-image-ocr's worker, aggregates text + progress — §6 Phase 3c)
  ai/
    gemini-client.ts           (server: instantiates GoogleGenAI once)
    prompts.ts                 (the exact prompt template, §7)
    summarize.ts                (server: calls Gemini, validates/parses JSON, throws typed errors)
  types.ts                     (ExtractionResult, SummaryResult, PipelineStatus, AppError types — §5)
  validation.ts                (MIME/size checks, shared client+server)
  utils.ts                     (formatBytes, wordCount, cn() re-export, etc.)
hooks/
  use-document-pipeline.ts     (the single state machine driving the whole page — §6)
public/
  (favicon, og-image)
.env.local                     (GEMINI_API_KEY=...)
README.md
```

---

## 5. Data contracts (`lib/types.ts`) — write this file first, everything else imports from it

```ts
export type FileKind = "pdf" | "image";

export type PipelineStage =
  | "idle"
  | "validating"
  | "extracting"
  | "summarizing"
  | "done"
  | "error";

export interface ExtractionResult {
  text: string;
  method: "pdf-parse" | "ocr" | "pdf-ocr-fallback";
  pageCount?: number;         // pdf only (both pdf-parse and pdf-ocr-fallback)
  ocrConfidence?: number;     // image + pdf-ocr-fallback, 0-100, avg from tesseract.js
  charCount: number;
  wordCount: number;
  truncated?: {                // set only when pdf-ocr-fallback hit the page cap
    pagesAnalyzed: number;
    pagesTotal: number;
  };
}

export const MAX_OCR_FALLBACK_PAGES = 20; // pdf-ocr-fallback page cap — §6 Phase 3c

export interface SummaryResult {
  shortSummary: string;
  mediumSummary: string;
  longSummary: string;
  keyPoints: string[];
  improvementSuggestions: string[];
}

export type SummaryLength = "short" | "medium" | "long";

export interface AppError {
  stage: PipelineStage;
  code:
    | "unsupported_file_type"
    | "file_too_large"
    | "pdf_parse_failed"
    | "pdf_no_text_found"
    | "pdf_ocr_fallback_failed"
    | "ocr_failed"
    | "ocr_no_text_found"
    | "ai_request_failed"
    | "ai_invalid_response"
    | "network_error";
  message: string;      // human-readable, shown in <ErrorBanner>
  retryable: boolean;
}
```

**Rule:** no component may throw a raw `Error` — every failure path constructs an `AppError` and passes it up to `useDocumentPipeline`, which is the only place that holds pipeline state. This is what makes error handling and loading states consistent across the app (brief's "basic error handling" + "loading states" requirements).

**Note on `pdf_no_text_found`:** as of Phase 3c, this code is no longer surfaced to the user as a terminal error — receiving it from `/api/extract-pdf` is now an internal signal inside `useDocumentPipeline` that triggers the client-side OCR fallback automatically (§6 Phase 3c). It only becomes a real, user-facing terminal error if the fallback *also* fails to find text, in which case it's reported as `ocr_no_text_found` (the document is genuinely blank/unreadable, not just missing a text layer). `pdf_ocr_fallback_failed` is reserved for the rasterization step itself breaking (e.g. a corrupted or encrypted PDF that `pdfjs-dist` can't render) — distinct from "rendered fine, OCR just found nothing."

---

## 6. Phased build plan

Each phase lists: goal, exact steps, files touched, and a done-when checklist. Build in order — later phases assume earlier ones are complete. Estimated time is for a single developer (or agent) working linearly.

### Phase 0 — Environment & scaffolding (≈20 min)

1. `npx create-next-app@latest . --typescript --tailwind --app --src-dir=false --import-alias "@/*"` — run **in this directory**, answer "yes" to overwrite when it conflicts with the existing `layout.tsx`/CSS (we'll restore those next).
2. Immediately restore the provided design:
   - Overwrite the generated `app/globals.css` with the exact contents of `sample-design.css`.
   - Overwrite the generated `app/layout.tsx` with the exact contents of the provided `layout.tsx`, **except**: drop `Georgia` from the `next/font/google` import and drop the `fontSerif`/`Georgia(...)` block entirely (Georgia is a system/web-safe font, not a Google Font — `next/font/google` cannot serve it and the build will fail if you leave it in). Do **not** try to compensate for the removal in `layout.tsx` — `sample-design.css` already hardcodes `--font-serif: Georgia, serif;` as a literal value in `:root`, so the serif token still resolves correctly without a font loader; it just relies on the visitor's OS having Georgia installed (true on Windows/macOS, not guaranteed on Linux/Android — acceptable for this scope, flag as a known limitation in Phase 10's README rather than solving it here). Then update only the `metadata` export (`title: "Document Summary Assistant"`, a one-line `description`).
3. `npx shadcn@latest init` — when prompted for the base color/style, choose "Neutral"/defaults and **let it detect the existing CSS variables** (it should recognize the `@theme inline` block already present); do not let it overwrite `globals.css` — decline that prompt if asked. **It may also refuse to run because `layout.tsx` already exists** (separately from the `globals.css` conflict) — if so, this is expected, not a blocker: move `app/layout.tsx` aside (e.g. rename to `layout.tsx.bak`), run `npx shadcn@latest init -f`, then restore your saved `layout.tsx` over whatever `init` generated. After restoring, diff it against the version from step 2 to confirm only the file you intentionally saved came back — `shadcn init` should not have injected anything else into it.
4. Install component primitives: `npx shadcn@latest add button card tabs badge alert skeleton progress separator tooltip sonner`
5. Install libraries:
   ```
   npm install react-dropzone unpdf tesseract.js @google/genai
   ```
6. Create `.env.local`:
   ```
   GEMINI_API_KEY=your_key_from_ai.google.dev
   ```
   Add `.env.local` to `.gitignore` (Next.js does this by default — verify).
7. **Done when:** `npm run dev` shows the default Next.js page styled with the provided lime/green theme (visually confirm the primary button color and rounded corners match `sample-design.css` tokens), and `npx tsc --noEmit` passes.

### Phase 1 — Core types, validation, layout shell (≈30 min)

1. Write `lib/types.ts` exactly as specified in §5.
2. Write `lib/validation.ts`:
   ```ts
   export const ACCEPTED_MIME_TYPES = ["application/pdf", "image/png", "image/jpeg", "image/webp"];
   export const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15MB
   export function validateFile(file: File): AppError | null { ... }
   export function fileKind(file: File): FileKind { return file.type === "application/pdf" ? "pdf" : "image"; }
   ```
3. Build `components/layout/theme-toggle.tsx` exactly as specified in §3a (View Transitions circular reveal, with the feature-check fallback), `components/layout/header.tsx` (app name/logo + renders `<ThemeToggle />`), and `components/layout/footer.tsx` (simple text, link to GitHub repo — placeholder until Phase 9).
4. Add the two supporting pieces from §3a: the `::view-transition-old/new(root)` override appended to `app/globals.css`, and the anti-flicker inline script in the `<head>` of `app/layout.tsx`.
5. Wire header/footer into `app/layout.tsx` around `{children}` inside the body (a flex column, header/main/footer, `min-h-screen`).
6. **Done when:** clicking the toggle plays a circle expanding from the button outward over ~0.5s, sweeping to the new theme (verify in Chrome/Edge); reloading the page after switching to dark never flashes light first; toggling still works instantly (no crash, just no animation) in a browser without View Transitions support.

### Phase 2 — Upload UI (≈45 min)

1. `components/upload/dropzone.tsx`: wraps `useDropzone` from `react-dropzone`, `accept` restricted to `ACCEPTED_MIME_TYPES`, `maxSize` = `MAX_FILE_SIZE_BYTES`, single-file (`maxFiles: 1`). Visual states: idle (dashed border, `--border` token, upload icon, "Drag & drop a PDF or image, or click to browse"), drag-active (border becomes `--primary`, background tints `--accent`), rejected (shows inline error via `validateFile`).
2. `components/upload/file-preview-card.tsx`: once a file is accepted, show a `Card` with file icon (PDF vs image, pick a distinct lucide icon per kind — shadcn ships with `lucide-react`), file name, formatted size (`lib/utils.ts#formatBytes`), and a "Remove" (secondary button) + "Generate Summary" (primary button, `--primary` token) pair.
3. Both components are **presentational only** — no pipeline logic here, they call `onFileAccepted(file)` / `onRemove()` / `onSubmit()` props supplied by `page.tsx`.
4. **Done when:** dragging a valid PDF/image shows the preview card; dragging an oversized or wrong-type file shows an inline rejection message without crashing; works via click-to-browse too.

### Phase 3 — Extraction pipeline (≈135 min, includes 3c) — the core technical requirement

**3a. PDF extraction (server route)**

`app/api/extract-pdf/route.ts`:
```ts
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
      // error, so pageCount is returned here too (the fallback needs it to know
      // how many pages to rasterize and whether the MAX_OCR_FALLBACK_PAGES cap applies).
      return Response.json({ code: "pdf_no_text_found", pageCount: totalPages }, { status: 422 });
    }
    return Response.json({ text, pageCount: totalPages, method: "pdf-parse" });
  } catch (e) {
    return Response.json({ code: "pdf_parse_failed" }, { status: 500 });
  }
}
```
`lib/extraction/extract-pdf.ts` (client-side caller): `postFormData("/api/extract-pdf", file)` → returns `ExtractionResult` or throws `AppError`.

**3b. Image OCR (client-side)**

`lib/extraction/extract-image-ocr.ts`:
```ts
import { createWorker } from "tesseract.js";

export async function extractImageText(
  file: File,
  onProgress: (pct: number) => void
): Promise<ExtractionResult> {
  const worker = await createWorker("eng", 1, {
    logger: (m) => { if (m.status === "recognizing text") onProgress(Math.round(m.progress * 100)); },
  });
  try {
    const { data } = await worker.recognize(file);
    if (!data.text || data.text.trim().length < 5) {
      throw { code: "ocr_no_text_found" } satisfies Partial<AppError>;
    }
    return {
      text: data.text,
      method: "ocr",
      ocrConfidence: data.confidence,
      charCount: data.text.length,
      wordCount: data.text.trim().split(/\s+/).length,
    };
  } finally {
    await worker.terminate();
  }
}
```
Note: `tesseract.js` v5 lazy-loads its worker/wasm/lang-data from a CDN by default — for a submission with a hard 8-hour budget, **leave the CDN defaults** (don't self-host the wasm/traineddata) unless offline dev is required; it's the fastest path to a working demo.

**3c. Scanned-PDF fallback (client-side) — auto-triggered when 3a returns `pdf_no_text_found`**

Install: `npm install pdfjs-dist` (in addition to the Phase 0 list). This is the one genuinely new dependency for this phase — everything else reuses 3a/3b's output shapes.

**Worker file gotcha (the #1 thing that silently breaks this in Next.js):** `pdfjs-dist` needs its `pdf.worker.min.mjs` served as a static asset — it can't be bundled inline by webpack/Turbopack the way a normal import is. Copy it once into `public/` at setup time:
```
cp node_modules/pdfjs-dist/build/pdf.worker.min.mjs public/pdf.worker.min.mjs
```
and point the library at it in code (`GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs"`, shown below). If this step is skipped, page rendering fails silently or hangs — there is no obvious error message, so don't skip it.

`lib/extraction/extract-pdf-ocr-fallback.ts`:
```ts
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import { extractImageText } from "./extract-image-ocr";
import { MAX_OCR_FALLBACK_PAGES, type ExtractionResult } from "@/lib/types";

GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

export async function extractPdfViaOcrFallback(
  file: File,
  totalPages: number,
  onProgress: (pct: number) => void // aggregated 0-100 across all pages
): Promise<ExtractionResult> {
  const pagesToRun = Math.min(totalPages, MAX_OCR_FALLBACK_PAGES);
  const buffer = await file.arrayBuffer();
  const pdf = await getDocument({ data: buffer }).promise;

  const pageTexts: string[] = [];
  let confidenceSum = 0;

  for (let pageNum = 1; pageNum <= pagesToRun; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 2 }); // 2x scale = meaningfully better OCR accuracy than 1x
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext("2d")!;
    await page.render({ canvasContext: ctx, viewport }).promise;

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
    throw { code: "ocr_no_text_found" } satisfies Partial<AppError>;
    // reaching here means: rendered fine, ran OCR on every page, still found
    // nothing — the document is genuinely blank/unreadable, not just missing
    // a text layer. pdf_ocr_fallback_failed is reserved for rendering itself
    // throwing (corrupted/encrypted PDF), not this case.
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
```

3. Wire all three into `hooks/use-document-pipeline.ts` (see §6 Phase 6 for the full hook):
   - `runExtraction(file)` dispatches to 3a or 3b based on `fileKind(file)`, sets stage to `"extracting"`.
   - If a PDF (3a) succeeds with real text → done, store the `ExtractionResult` immediately.
   - If a PDF (3a) returns `pdf_no_text_found` → **do not surface an error** — instead set a UI caption like *"This looks like a scanned document — running OCR…"* and call `extractPdfViaOcrFallback(file, pageCount, onProgress)` (3c) automatically, still under stage `"extracting"`.
   - If 3c also fails to find text → *now* surface `ocr_no_text_found` as a real terminal error (the document truly has no readable content).
   - If a `truncated` field comes back on the result, show a small non-fatal notice ("Analyzed the first 20 of 45 pages") — this is informational, not an `AppError`, and shouldn't block rendering the rest of the pipeline.
   - On any success path, immediately store the `ExtractionResult` so the Extracted Text tab can render **before** summarization even starts (fast perceived feedback, matches the "Extracted Source Information" feature being independently useful).
4. **Done when:** uploading a text-based PDF returns real extracted text within ~1-2s; uploading a photographed/scanned document image returns OCR'd text with a visible 0→100% progress bar; uploading a **scanned PDF with no text layer** transparently falls through to OCR (no error shown to the user) and still produces extracted text plus a working summary; a PDF longer than 20 pages with no text layer completes with a visible "first 20 of N pages" notice instead of hanging indefinitely; a genuinely corrupted PDF or a blank/illegible image still surfaces the correct terminal `AppError` code instead of hanging.

### Phase 4 — AI summarization service (≈75 min)

1. `lib/ai/gemini-client.ts`:
   ```ts
   import { GoogleGenAI } from "@google/genai";
   export const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
   ```
2. `lib/ai/prompts.ts` — see exact template in §7 below.
3. `lib/ai/summarize.ts`:
   ```ts
   import { ai } from "./gemini-client";
   import { buildSummaryPrompt } from "./prompts";
   import type { SummaryResult } from "@/lib/types";

   export async function generateSummary(text: string, fileName: string): Promise<SummaryResult> {
     const response = await ai.models.generateContent({
       model: "gemini-2.5-flash",
       contents: buildSummaryPrompt(text, fileName),
       config: {
         responseMimeType: "application/json",
         responseSchema: SUMMARY_RESPONSE_SCHEMA, // §7
       },
     });
     const parsed = JSON.parse(response.text);
     // runtime-validate shape (all 5 fields present, arrays non-empty) before returning
     return parsed as SummaryResult;
   }
   ```
4. `app/api/summarize/route.ts`: POST `{ text: string; fileName: string }` → truncate `text` to a safe input ceiling (e.g. first ~60,000 characters — plenty for `gemini-2.5-flash`'s context window and avoids pathological inputs), call `generateSummary`, catch and map errors to `{ code: "ai_request_failed" | "ai_invalid_response" }` with proper HTTP status codes (502/500), return `SummaryResult` as JSON on success.
5. **Done when:** POSTing extracted text to `/api/summarize` returns valid JSON matching `SummaryResult` for a real document; a deliberately empty/garbage string still returns a graceful error, not a 500 stack trace to the client.

### Phase 5 — Results UI (≈75 min)

1. `components/pipeline/stage-indicator.tsx`: horizontal 3-step tracker (Upload → Extract → Summarize), each step shows idle/active(spinner)/done(check, `--primary`)/error(x, `--destructive`) — driven purely by `pipelineStage` from the hook.
2. `components/results/results-tabs.tsx`: shadcn `Tabs` with four triggers — **Summary**, **Key Points**, **Suggestions**, **Extracted Text** — only rendered once `SummaryResult` exists (and Extracted Text tab can render earlier, right after extraction, as noted in Phase 3).
3. `components/results/summary-panel.tsx`: a segmented control (three `Button`s or a shadcn `Tabs` nested, styled as pill toggle using `--primary` for the active pill) for Short/Medium/Long, swapping which string from `SummaryResult` is shown — **no network call on toggle**, pure client state.
4. `components/results/key-points-list.tsx`: render `keyPoints` as a list of `Card`/`Badge`-accented rows (small check-circle icon + text), using `--accent` background tint per item.
5. `components/results/improvement-suggestions-list.tsx`: same list pattern, but framed as advice cards (numbered, e.g. "1. Tighten the introduction — it repeats the abstract almost verbatim").
6. `components/results/extracted-text-viewer.tsx`: scrollable `Card` (`max-h-[500px] overflow-y-auto`), text rendered in `font-serif`, a small mono-font metadata row above it (`word count · page count or OCR confidence · extraction method`), and a "Copy to clipboard" secondary button.
7. Assemble `app/page.tsx`: top hero/heading, `Dropzone`/`FilePreviewCard` (hidden once a result exists, replaced by a "Summarize another document" reset button), `StageIndicator`, then `ResultsTabs` once data exists. All loading/error states route through the shared components from Phase 6.
8. **Done when:** full happy path — drop a PDF → see extraction progress → see extracted text → see "Generating summary…" → see all four tabs populated, length toggle instant, copy button works.

### Phase 6 — Orchestration, error handling, loading states (≈45 min)

1. `hooks/use-document-pipeline.ts` — the single source of truth:
   ```ts
   interface PipelineState {
     stage: PipelineStage;
     file: File | null;
     extraction: ExtractionResult | null;
     summary: SummaryResult | null;
     error: AppError | null;
     ocrProgress: number;               // 0-100, meaningful during image extraction AND pdf-ocr-fallback
     extractionCaption: string | null;   // e.g. "This looks like a scanned document — running OCR (page 3 of 12)…"
     extractionNotice: string | null;    // non-fatal info, e.g. "Analyzed the first 20 of 45 pages" — NOT an AppError
   }
   // exposes: selectFile, removeFile, startPipeline, reset, retry
   ```
   `startPipeline()` runs: validate → (stage="extracting") extract → (stage="summarizing") call `/api/summarize` → (stage="done"). The extraction step internally tries 3a first for PDFs and transparently falls through to 3c on `pdf_no_text_found` (updating `extractionCaption` as it switches paths) — this fallback logic lives entirely inside the hook, not in `page.tsx` or any component, so the rest of the app just sees "extracting" for longer with a changing caption. Any thrown `AppError` sets `stage="error"` and `error`, and is caught **once**, centrally — no component needs its own try/catch beyond calling `retry()`.
2. `components/shared/error-banner.tsx`: shadcn `Alert` (destructive variant), shows `error.message`, and a "Try again" button when `error.retryable`, wired to `retry()`.
3. `components/shared/empty-state.tsx`: shown before any file is selected — brief instructional copy + icon.
4. Loading states checklist — every async boundary must have a visible state, no silent waits:
   - File validating: instant, no spinner needed (client-side, synchronous).
   - PDF extracting (has text layer): `Skeleton` blocks where the Extracted Text panel will appear, "Extracting text from your PDF…" caption.
   - Image OCR: real progress bar (`Progress` component) bound to `ocrProgress`, caption "Reading text from your image… {ocrProgress}%".
   - Scanned-PDF fallback (3c): same `Progress` bar bound to the aggregated `ocrProgress`, but caption switches to `extractionCaption`, e.g. "This looks like a scanned document — running OCR (page {n} of {pagesToRun})…" — this transition (silent 3a→3c handoff) is the one place in the app where the loading state itself needs to change mid-flight without looking like an error, so don't skip verifying it visually.
   - Summarizing: `Skeleton` blocks in the Summary tab shape, caption "Generating your summary…", plus disable the "Summarize" trigger to prevent double-submits.
   - If `extractionNotice` is set (page-cap truncation), show it as a small dismissible inline note near the Extracted Text tab, not as an `Alert`/error — it's informational, the pipeline still succeeded.
5. **Done when:** every failure mode from §5's `AppError.code` list has been manually triggered at least once (see Phase 8 test matrix) and shows a correct, non-crashing, human-readable message with a working retry where applicable.

### Phase 7 — Responsive & accessibility polish (≈40 min)

1. Test/adjust at 375px (mobile), 768px (tablet), 1280px (desktop) breakpoints using Tailwind's `sm:`/`md:`/`lg:` prefixes — stage indicator collapses to icons-only on mobile, results tabs become a scrollable row instead of wrapping, dropzone padding shrinks.
2. Ensure the dropzone remains a large enough tap target on mobile (min 44px interactive height per element).
3. Keyboard/a11y pass: dropzone reachable via Tab + Enter/Space triggers file picker; all icon-only buttons get `aria-label`; live regions (`aria-live="polite"`) on the stage-indicator caption so screen readers announce progress changes; color contrast check on `--primary-foreground` over `--primary` (should already pass — it's pure black on lime).
4. **Done when:** page is fully usable (upload → result) on a real phone or DevTools device emulation, and a keyboard-only pass can complete the same flow.

### Phase 8 — Testing pass (≈30 min)

Manual QA matrix — run every row before calling this done:

| # | Input | Expected |
|---|---|---|
| 1 | Clean text-based PDF (e.g. a public research paper) | Fast extraction, all 4 tabs populate correctly |
| 2 | Scanned/photographed image of a page (real phone photo) | OCR progress bar completes, text roughly matches the image |
| 3 | Image with no readable text (a photo of a landscape) | `ocr_no_text_found` error, friendly message, no crash |
| 4 | Scanned PDF (e.g. print-to-PDF a phone photo, or an image pasted into a blank PDF) with no text layer | **No error shown.** Caption silently switches to "This looks like a scanned document — running OCR…", progress bar completes, `method: "pdf-ocr-fallback"` in the result, all 4 tabs populate correctly |
| 5 | Scanned PDF with > 20 pages, no text layer | Completes using only the first 20 pages, `extractionNotice` shown ("Analyzed the first 20 of N pages"), summary still generated from what was captured — not a hard failure |
| 6 | Image with no readable text (a photo of a landscape) | `ocr_no_text_found` error, friendly message, no crash |
| 7 | Corrupted / unparseable / encrypted PDF | `pdf_ocr_fallback_failed` (or `pdf_parse_failed` if it fails before reaching the fallback), friendly message, no crash |
| 8 | File > 15MB | Rejected client-side before any upload attempt |
| 9 | Wrong file type (.docx, .txt) | Rejected client-side with clear message |
| 10 | Kill network / invalid API key mid-summarize | `ai_request_failed`, retry button works once connectivity restored |
| 11 | Very short document (one sentence) | Gemini still returns valid JSON in all 3 lengths, no crash on short input |
| 12 | Toggling Short/Medium/Long repeatedly | No extra network calls (verify in DevTools Network tab) |
| 13 | Full flow on mobile viewport | Matches Phase 7 acceptance |

Collect 3-5 sample documents from public sources for this matrix (e.g. a Wikipedia "Save as PDF" export, a public-domain PDF from Project Gutenberg, a phone photo of a printed page, a screenshot of an article) — this satisfies the brief's "collect test data from public sources" note.

### Phase 9 — Deployment (≈25 min)

1. Push to a new GitHub repo (public, since a repo link is a required deliverable).
2. Import the repo in Vercel → framework auto-detected as Next.js → add `GEMINI_API_KEY` under Project Settings → Environment Variables (Production + Preview) → Deploy.
3. Verify the deployed URL end-to-end (repeat the Phase 8 happy-path row against production, not just localhost — serverless cold starts can behave differently than `next dev`).
4. **Done when:** the hosted URL performs the full pipeline successfully and the GitHub repo is public with the latest commit deployed.

### Phase 10 — Documentation (≈25 min)

1. `README.md` — sections: **What this is** (2-3 lines), **Live demo** (URL), **Features** (map directly to the brief's 4 numbered features — call out that scanned PDFs with no text layer are auto-detected and OCR'd transparently, not just "text PDFs"), **Tech stack** (table from §2), **Architecture** (the diagram from §4), **Running locally** (`git clone`, `npm install`, `.env.local` with `GEMINI_API_KEY`, `npm run dev`), **Known limitations** (15MB size cap, English-only OCR by default, scanned-PDF fallback capped at the first 20 pages), **Approach write-up** (the 200-word deliverable, embedded here or linked).
2. Approach write-up (200 words max, required deliverable) — draft covering: the extract-then-summarize pipeline decision, why OCR runs client-side, why one structured Gemini call instead of four separate calls, and the design-token-driven UI. Write this **after** the build so it reflects what was actually shipped, not the plan.
3. **Done when:** a stranger cloning the repo can get it running locally from the README alone.

---

## 7. Exact Gemini prompt & schema (`lib/ai/prompts.ts`)

Single call, structured JSON output via `responseSchema` (Gemini's constrained decoding — guarantees parseable JSON, no manual regex/markdown-fence stripping needed):

```ts
export const SUMMARY_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    shortSummary: { type: "string", description: "1-2 sentence overview of the document's primary premise." },
    mediumSummary: { type: "string", description: "1-2 paragraph breakdown of the core sections and arguments." },
    longSummary: { type: "string", description: "Comprehensive multi-paragraph synthesis covering detailed information across the whole document." },
    keyPoints: { type: "array", items: { type: "string" }, description: "5-8 essential takeaways as standalone bullet points." },
    improvementSuggestions: {
      type: "array",
      items: { type: "string" },
      description: "3-6 concrete, actionable suggestions for improving THIS document's content (clarity, structure, missing information, weak arguments) — not suggestions about the app.",
    },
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
```

Route handler passes `config.responseSchema = SUMMARY_RESPONSE_SCHEMA` and `config.responseMimeType = "application/json"` on the `generateContent` call (Phase 4, step 3).

---

## 8. Cut list (if time runs short — cut top-down, each item is independently droppable)

1. Circular-reveal theme-toggle animation (§3a) → fall back to an instant class swap, no View Transitions code at all. Keep the toggle itself; only the animation is optional polish.
2. Dark mode toggle entirely (tokens still work, just skip the UI toggle and default to `.dark` off).
3. OCR confidence display (keep OCR itself, drop just the confidence percentage in the metadata row).
4. Stage indicator visual component (fall back to a single caption line: "Extracting…" / "Summarizing…").
5. Multi-breakpoint polish beyond mobile+desktop (skip the tablet-specific tuning in Phase 7).
6. Page-cap truncation notice UI (§6 Phase 3c) → still cap at `MAX_OCR_FALLBACK_PAGES`, just skip the "analyzed first 20 of N" message; the pipeline still succeeds, it's silently partial.
7. The 13-row test matrix → cut to rows 1, 2, 4, 6, 8, 9, 10 only (the ones that prevent embarrassing crashes or silently wrong output).

**Last resort, not a first cut:** dropping Phase 3c entirely (scanned-PDF-without-text-layer fallback) and reverting to a hard `pdf_no_text_found` error. This was deliberately promoted out of the cut list — a scanned contract, medical record, or old research paper is an ordinary upload, not an edge case, and erroring on it means the tool fails at its core job for a large share of real-world PDFs. Only fall back to this if the time overrun described in §0 is genuinely unworkable, and call it out explicitly in the README's "Known limitations" if so — don't cut it silently.

**Never cut:** the four required features (multi-length summary, key points, suggestions, extracted text), drag-and-drop upload, basic error handling, loading states, mobile responsiveness at one breakpoint, deployment. These are explicitly graded in the brief.

---

## 9. Open decisions requiring a human call (flagged, not blocking)
- **Gemini API key provisioning**: needs a free Google AI Studio key created and pasted into `.env.local` / Vercel env vars — not something an agent can self-serve.
- **GitHub repo visibility/name and Vercel account**: needs the user's accounts; plan assumes both already exist or will be created during Phase 9.
- **`MAX_OCR_FALLBACK_PAGES` cap (currently 20)**: a judgment call balancing "don't hang the browser on a 300-page scanned book" against "don't silently truncate a legitimate document." 20 was picked as a reasonable default for a client-side OCR job; revisit this number if test documents (§8 Phase 8) turn out to commonly exceed it.
- **~9-hour total build time vs. the brief's 8-hour cap** (see §0): the overage is Phase 3c, kept in scope deliberately (see §8's "last resort" note) rather than cut for time — flagging in case the 8-hour cap is a hard constraint rather than a guideline.

---

## 10. Post-Build Changelog — Deviations from this Plan

This section documents everything that changed during the actual build compared to the plan above. Added after implementation was complete.

### 10a. Features Added (Not in the Original Plan)

| # | Addition | Details |
|---|---|---|
| 1 | **Eye Care mode (3rd theme)** | The plan specified only light/dark. A full `.eyecare` theme was added in `app/globals.css` with warm amber/sepia tones, plus a dedicated toggle button. The anti-flicker `<head>` script in `layout.tsx` was extended to handle `eyecare` alongside `dark`. |
| 2 | **Floating toolbar (`components/layout/toolbar.tsx`)** | The plan called for the theme toggle to live inside `header.tsx`'s nav bar. Instead, a new floating pill toolbar was built at the bottom-center of the screen containing: dark/light toggle, eye care toggle, and a GitHub link. The `ThemeToggle` component still exists but `Toolbar` is the one wired into `layout.tsx`. The header's nav section is now empty (with a comment explaining the move). |
| 3 | **Gemini model upgraded** | Plan specified `gemini-2.5-flash`. The actual code in `lib/ai/summarize.ts` uses `gemini-3.6-flash` (newer model available at build time). |
| 4 | **Stronger AI response validation** | `lib/ai/summarize.ts` explicitly checks all 5 required fields (`shortSummary`, `mediumSummary`, `longSummary`, `keyPoints`, `improvementSuggestions`) are present before returning, throwing a distinct `"Invalid response format from Gemini API"` error. The plan loosely said "runtime-validate shape" without specifying the check. |
| 5 | **OCR fallback error handling for corrupted PDFs** | `lib/extraction/extract-pdf-ocr-fallback.ts` wraps the `getDocument()` call in a try/catch that throws `pdf_ocr_fallback_failed` specifically for corrupted/encrypted PDFs that `pdfjs-dist` can't render. The plan's §5 types mentioned this error code but the Phase 3c code sample didn't include this guard. |
| 6 | **Dynamic `pdfjs-dist` import** | The plan used a top-level `import { getDocument, GlobalWorkerOptions } from "pdfjs-dist"` and a module-level `GlobalWorkerOptions.workerSrc = ...`. The actual code uses `await import("pdfjs-dist")` dynamically inside the function body to avoid `DOMMatrix is not defined` errors during SSR/build. |
| 7 | **Summary panel font controls** | The plan only specified a Short/Medium/Long pill toggle. The built `summary-panel.tsx` adds: a font-family switcher (sans/serif/mono buttons) and font-size zoom controls (`ZoomIn`/`ZoomOut` from lucide-react) in a secondary toolbar row. |

### 10b. Features Added Then Removed (Reverted to Match Plan)

| # | Feature | What Happened |
|---|---|---|
| 1 | **Drawing Notepad tab** | A 5th tab ("Notepad") was added with a `DrawingNotepad` component (`components/results/drawing-notepad.tsx`) featuring a canvas with pen, highlighter, text, and eraser tools. This was not in the plan (which specified 4 tabs). **Removed** — the component file was deleted, the tab trigger and tab content were removed from `results-tabs.tsx`, and the grid changed from `sm:grid-cols-5` back to `sm:grid-cols-4`. |
| 2 | **Highlighter tool in Summary panel** | A text highlighter was added to `summary-panel.tsx` — it made the summary text `contentEditable`, added 4 color highlight buttons (Yellow, Green, Pink, Blue) with `document.execCommand("hiliteColor")`, and included `HIGHLIGHT_COLORS` constants and an `applyHighlight()` function. Also added event handlers (`onKeyDown`, `onPaste`, `onCut`, `onDrop`) to restrict editing to only highlighting and added `caret-transparent` to hide the text cursor. **Removed** — all highlighter controls, colors, `contentEditable`, and the restrictive event handlers were stripped. The summary text is now a plain read-only `<div>` as originally planned. |

### 10c. Structural Modifications (Built Differently from Plan)

| # | Area | Plan Said | What Was Built |
|---|---|---|---|
| 1 | Theme toggle location | Inside `header.tsx`'s nav, as a `<button>` with `bg-secondary` styling, `size-11` | Moved to a standalone `fixed bottom-6 right-6` floating button in `theme-toggle.tsx`, then superseded by the floating `toolbar.tsx` at `fixed bottom-6 left-1/2 -translate-x-1/2`. Header nav is empty. |
| 2 | Theme toggle animation | Circle always expands outward, always targets `::view-transition-new(root)` | `theme-toggle.tsx` adds directionality: dark→light reverses the clip-path array and targets `::view-transition-old(root)` instead, creating a "shrink inward" effect. The `toolbar.tsx` version keeps the simpler always-expand behavior. |
| 3 | `pdfjs-dist` render call | `page.render({ canvasContext: ctx, viewport })` | `page.render({ canvasContext: ctx, canvas, viewport })` — passes the `canvas` element as well (required by newer `pdfjs-dist` versions). |
| 4 | Tabs count | 4 tabs: Summary, Key Points, Suggestions, Source Text | Briefly 5 (with Notepad), now back to the original 4 after removal. |

### 10d. Phases Not Yet Completed

| Phase | Status |
|---|---|
| Phase 9 — Deployment | Not started. GitHub repo not created, Vercel not deployed. |
| Phase 10 — Documentation | Partially done. `README.md` exists with correct content but has placeholder URLs for live demo and GitHub repo. |

---

## 11. Deployment & GitHub Cleanup Plan

This section covers what remains to ship the project — clean up the repo for GitHub and deploy to Vercel.

### 11a. Problem: Vercel Payload Limit

The current `/api/extract-pdf` route receives the full PDF file as `FormData`. Vercel's Hobby tier caps serverless function request bodies at **4.5 MB**. The client-side 15 MB limit would fail on deploy for any file > 4.5 MB.

**Solution:** Move PDF text extraction to the client side using `unpdf` (which works in browsers via pdf.js). This eliminates the server route entirely — **zero bytes of the file touch the server**. The only remaining API call (`/api/summarize`) sends just a text string (~60 KB max after truncation). No Vercel Blob, no database, no extra add-ons needed — the app is stateless.

### 11b. Files to Delete Before GitHub Push

| File/Directory | Why |
|---|---|
| `Copy of Document Summary Assistant- Assignment 3 (5) (1) (1).pdf` | Assignment brief, not project code |
| `simmilar existing sites info.docx` | Research notes, 1 MB |
| `sample-design.css` | Design reference, already copied into `globals.css` |
| `CLAUDE.md` | Agent config file |
| `AGENTS.md` | Agent config file (auto-generated by Next.js) |
| `document-summary-dashboard/` | Stale scaffold directory |
| `document-summary-dashboard-light/` | Stale scaffold directory |
| `tsconfig.tsbuildinfo` | Auto-generated, already in `.gitignore` |

### 11c. Code Changes for Deployment

1. **Move PDF extraction client-side** (`lib/extraction/extract-pdf.ts`): Replace `fetch("/api/extract-pdf")` with direct `unpdf` usage in the browser (`getDocumentProxy()` + `extractText()`). Same error shape so OCR fallback still triggers seamlessly.
2. **Delete `/api/extract-pdf/` route**: No longer needed.
3. **Create `.env.example`**: With `GEMINI_API_KEY=your_key_here` for collaborators.
4. **Update `.gitignore`**: Add `AGENTS.md`, `CLAUDE.md`, `IMPLEMENTATION_PLAN.md`.
5. **Update `README.md`**: Fill in GitHub/demo URLs, update architecture diagram to reflect client-side PDF parsing.

### 11d. Architecture After Deployment Changes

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

All file I/O stays in the browser. Only a small text payload ever reaches Vercel.

---

## 12. Stage 2 — Persistence: History + Shareable Summaries

**Prerequisite:** Stage 1 (§11) must be live and stable first. You want a known-good stateless version in git history to roll back to if the DB layer misbehaves.

### 12a. Architecture

```
Browser                                          Vercel
┌──────────────────────────────────┐    ┌─────────────────────────────────┐
│  File selected (PDF/Image)       │    │                                 │
│         │                        │    │  /api/summarize (UNCHANGED)     │
│         ▼                        │    │  POST { text, fileName }        │
│  Extract text (client-side)      │    │  → Gemini call → return summary │
│         │                        │    │                                 │
│         ├──► POST /api/summarize ┼──► │  /api/documents (NEW)           │
│         │    (text only)         │    │  POST { summary, metadata,      │
│         │                        │    │         blobUrl, sessionId }    │
│         └──► Upload original to  │    │  → INSERT into Postgres         │
│              Vercel Blob         │    │  → return { documentId }        │
│              (PARALLEL, via      │    │                                 │
│               client SDK)        │    │  /api/blob-upload-token (NEW)   │
│                                  │    │  → scoped token for client Blob │
│  Both complete ─► persist row    │    │                                 │
│         │                        │    │  /api/documents/[id] (NEW)      │
│         ▼                        │    │  GET → single doc (history +    │
│  Display results + save to       │    │        share page)              │
│  history automatically           │    │  DELETE → remove doc + blob     │
│                                  │    │                                 │
│  /history page ── GET list ──────┼──► │  /api/documents (NEW)           │
│  /s/[id] page ── GET single ─────┼──► │  GET → filtered by session      │
└──────────────────────────────────┘    │                                 │
                                        │  /api/cron/cleanup (NEW)        │
                                        │  Daily → delete rows + blobs    │
                                        │  older than 30 days             │
                                        └─────────────────────────────────┘
```

**Key design decision:** `/api/summarize` stays **stateless and unchanged** from Stage 1. Persistence is handled by a separate `/api/documents` route. This means:
- The core summarize flow is untouched (Stage 1 is truly a rollback point)
- The "quick generate without saving" flow is free — just don't call the persist route
- Blob upload and Gemini call run **in parallel** (blob upload is hidden behind Gemini latency, saving ~1-2s)

**Error handling principle:** Persistence is **best-effort**. If the Gemini call succeeds but the DB insert or Blob upload fails, the user **still sees their summary**. A toast ("Couldn't save to history") is shown, but the core flow never breaks.

### 12b. Tool Choices

| Purpose | Tool | Why |
|---|---|---|
| File storage | **Vercel Blob** (dashboard → Storage → Create → Blob) | Free Hobby tier, native to existing Vercel project, auto-injects `BLOB_READ_WRITE_TOKEN` |
| Database | **Neon Postgres via Vercel Storage tab** (dashboard → Storage → Create → Postgres) | Serverless Postgres, generous free tier, same dashboard as Blob, env vars auto-wired — no separate signup |
| Scheduled cleanup | **Vercel Cron Jobs** (free on Hobby, `vercel.json` cron config) | Prevents free-tier storage from filling up silently over months |
| Session identity | **Plain `httpOnly` cookie**, `crypto.randomUUID()` | No auth needed for "my history on this device" — real login is a future upgrade, not needed now |

**Explicitly not adding:** user accounts/login, an ORM (raw `@vercel/postgres` `sql` tagged queries are enough for one table — Drizzle/Prisma would be overhead).

### 12c. Database Schema (single table)

```sql
CREATE TABLE documents (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id              UUID NOT NULL,
  file_name               TEXT NOT NULL,
  file_size               INT NOT NULL,
  mime_type               TEXT NOT NULL,
  blob_url                TEXT NOT NULL,
  extraction_method       TEXT NOT NULL,      -- 'pdf-parse' | 'ocr' | 'pdf-ocr-fallback'
  page_count              INT,
  word_count              INT,
  char_count              INT,
  ocr_confidence          INT,                -- 0-100, null for native PDFs
  short_summary           TEXT NOT NULL,
  medium_summary          TEXT NOT NULL,
  long_summary            TEXT NOT NULL,
  key_points              JSONB NOT NULL,
  improvement_suggestions JSONB NOT NULL,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX documents_session_id_idx ON documents (session_id);
CREATE INDEX documents_created_at_idx ON documents (created_at);
```

Run once in Neon's SQL console after provisioning (dashboard → Storage → your Postgres → Query).

### 12d. New Files to Create

```
lib/
  session.ts                          -- read/set session_id cookie (crypto.randomUUID, httpOnly, sameSite: lax, 1yr expiry)
  db.ts                               -- thin wrapper around @vercel/postgres sql
app/
  api/
    blob-upload-token/route.ts        -- handleUpload() from @vercel/blob, issues scoped upload token
    documents/route.ts                -- POST (insert row), GET (list by session_id, paginated)
    documents/[id]/route.ts           -- GET (single doc), DELETE (remove row + blob, session_id check)
    cron/cleanup/route.ts             -- DELETE rows + blobs older than 30 days
  history/page.tsx                    -- history list page
  s/[id]/page.tsx                     -- public read-only share page (no session check)
vercel.json                           -- cron schedule config
```

### 12e. Build Phases

| # | Phase | Details |
|---|---|---|
| 1 | **Provision storage** | Vercel dashboard → Storage tab → add Blob store + add Postgres (Neon). Pull env vars into `.env.local` via `vercel env pull`. |
| 2 | **Run schema** | Execute the SQL above in Neon's console. |
| 3 | **Session cookie util** | `lib/session.ts`: read `session_id` cookie in API routes via `cookies()` from `next/headers`, set via `Set-Cookie` if absent. |
| 4 | **Client-side Blob upload** | Implement `@vercel/blob/client`'s `handleUpload` pattern — a small `/api/blob-upload-token` route + browser `upload()` call. **⚠️ Verify exact function signatures against [Vercel Blob client upload docs](https://vercel.com/docs/vercel-blob/client-upload) before trusting any AI-generated version.** |
| 5 | **Wire `/api/documents`** | POST route: receives `{ summary, metadata, blobUrl }`, reads `session_id` from cookie, INSERTs row, returns `{ documentId }`. GET route: returns paginated list filtered by session cookie. |
| 6 | **Update pipeline hook** | After Gemini call succeeds, fire blob upload + persist call in parallel (both best-effort). On failure: show toast, don't block results. |
| 7 | **History page** (`/history`) | GET `/api/documents` (session from cookie server-side), paginated (limit 20), reuse existing card/list UI patterns. Add "History" link to the toolbar. Show empty state if no documents. |
| 8 | **Share page** (`/s/[id]`) | GET `/api/documents/[id]`, no session check (intentionally public/unlisted). Reuse `results-tabs.tsx` / `summary-panel.tsx` in read-only mode — don't build new components. |
| 9 | **Delete from history** | DELETE `/api/documents/[id]` — verify `session_id` matches cookie, delete Postgres row AND Blob object (`del(blobUrl)`). |
| 10 | **Cleanup cron** | `vercel.json` cron hitting `/api/cron/cleanup` daily → delete rows + their Blob objects older than 30 days. Keeps free-tier storage from filling up. |
| 11 | **Update README** | Note this is a lightweight anonymous multi-tenant app (cookie session, not auth). Share links are unlisted-not-private by design (same tradeoff as Google Docs links). |

### 12f. Testing Checklist (Stage 2)

| # | Test | Expected |
|---|---|---|
| 1 | Upload a file and generate summary | Row appears in Neon console AND blob appears in Vercel Blob dashboard |
| 2 | Reload `/history` | The new document shows up in the list |
| 3 | Copy share link, open in incognito (no cookie) | Renders read-only, correctly, without needing history access |
| 4 | Delete a history item | Row AND blob both gone (check both dashboards, not just the UI) |
| 5 | Stage 1 "quick generate" flow | Still works — persistence doesn't break the core stateless flow |
| 6 | Blob upload fails (simulate) | Summary still displays, toast shows "Couldn't save to history" |
| 7 | DB insert fails (simulate) | Summary still displays, toast shows error, no crash |
| 8 | Open `/history` with no documents | Clean empty state, not a blank page or error |
| 9 | Cron cleanup | Documents older than 30 days are removed (verify in dashboards) |

### 12g. Guardrail Reminder

Blob and Postgres client SDKs (`put`, `del`, `handleUpload`, `sql`) are exactly the kind of API surface where AI-generated code invents a plausible-but-wrong signature (like the Gemini model-name issue from §10a). For every snippet touching `@vercel/blob` or `@vercel/postgres`:
1. Check it against the **current** Vercel docs before running it
2. Confirm success by looking at the **actual dashboard** (Blob file list, Neon table rows) — not just "no error was thrown"
