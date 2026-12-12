import { NextResponse } from "next/server";
import { demoSource } from "@/lib/demo";
import { runAdjustmentAgent } from "@/lib/coach/agent";
import { rateLimited } from "@/lib/rate-limit";

// Demo adjustment runs the same tool-using agent as /me, on sample data.
export async function POST(req: Request) {
  if (rateLimited(req)) return NextResponse.json({ error: "Rate limited — try again in a minute." }, { status: 429 });
  const { request } = await req.json().catch(() => ({ request: "" }));
  if (!request || typeof request !== "string" || request.length > 500) {
    return NextResponse.json({ error: "Tell the coach what to adjust." }, { status: 400 });
  }
  const result = await runAdjustmentAgent(demoSource, request);
  return NextResponse.json(result);
}
