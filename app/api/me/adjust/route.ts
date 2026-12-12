import { NextResponse } from "next/server";
import { currentUserId } from "@/lib/session";
import { getAccessToken } from "@/lib/db";
import { hevySource } from "@/lib/hevy";
import { runAdjustmentAgent } from "@/lib/coach/agent";
import { rateLimited } from "@/lib/rate-limit";

export async function POST(req: Request) {
  if (rateLimited(req)) return NextResponse.json({ error: "Rate limited — try again in a minute." }, { status: 429 });
  const userId = await currentUserId();
  const token = userId ? await getAccessToken(userId) : null;
  if (!token) return NextResponse.json({ error: "Connect Hevy first." }, { status: 401 });
  const { request } = await req.json().catch(() => ({ request: "" }));
  if (!request || typeof request !== "string" || request.length > 500) {
    return NextResponse.json({ error: "Tell the coach what to adjust." }, { status: 400 });
  }
  const result = await runAdjustmentAgent(hevySource(token), request);
  return NextResponse.json(result);
}
