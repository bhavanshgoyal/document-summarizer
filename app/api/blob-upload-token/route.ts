import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { getSessionId } from "@/lib/session";

export async function POST(request: Request): Promise<NextResponse> {
  const body = (await request.json()) as HandleUploadBody;
  const sessionId = await getSessionId();

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        // Here we could validate file size, type, etc.
        // We inject the sessionId so we know who owns the upload
        return {
          allowedContentTypes: ["application/pdf", "image/jpeg", "image/png", "image/webp"],
          maximumSizeInBytes: 15 * 1024 * 1024, // 15MB
          tokenPayload: JSON.stringify({ sessionId }),
        };
      },
      onUploadCompleted: async ({ blob, tokenPayload }) => {
        // Blob is fully uploaded!
        // We could theoretically insert the DB row here, but the browser
        // also needs to submit the Gemini summary. So we handle the DB
        // insert in a separate /api/documents POST after both finish.
        console.log(`Blob upload completed: ${blob.url}`, tokenPayload);
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 400 } // The webhook will retry 5 times waiting for a 200
    );
  }
}
