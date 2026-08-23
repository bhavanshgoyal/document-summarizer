import { cookies } from "next/headers";
import { randomUUID } from "crypto";

export async function getSessionId(): Promise<string> {
  const cookieStore = await cookies();
  const existingSession = cookieStore.get("session_id");

  if (existingSession?.value) {
    return existingSession.value;
  }

  const newSessionId = randomUUID();
  cookieStore.set("session_id", newSessionId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365, // 1 year
  });

  return newSessionId;
}
