import { NextResponse } from "next/server";
import { currentUserId } from "@/lib/session";
import { getAccessToken, createShareReport, type ShareReport } from "@/lib/db";
import { hevySource } from "@/lib/hevy";
import { demoSource } from "@/lib/demo";
import { buildPlan } from "@/lib/coach/plan";
import { rateLimited } from "@/lib/rate-limit";

// Create a shareable read-only weekly coach report link. Signed-in
// users share their real plan; signed-out shares the demo plan.
export async function POST(req: Request) {
  if (rateLimited(req)) return NextResponse.json({ error: "Rate limited — try again in a minute." }, { status: 429 });
  const userId = await currentUserId();
  const token = userId ? await getAccessToken(userId) : null;
  const source = token ? hevySource(token) : demoSource;
  const [profile, changes] = await Promise.all([source.getProfile(), buildPlan(source)]);
  const report: ShareReport = {
    username: profile.username,
    weekLabel: new Date().toISOString().slice(0, 10),
    changes: changes.map((c) => ({
      title: c.title, routineTitle: c.routineTitle, state: c.state,
      currentLoadKg: c.currentLoadKg, targetLoadKg: c.targetLoadKg,
      targetReps: c.targetReps, evidence: c.evidence, rule: c.rule,
    })),
  };
  const shareToken = await createShareReport(token ? userId : null, report);
  const origin = new URL(req.url).origin;
  return NextResponse.json({ url: `${origin}/r/${shareToken}`, demo: !token });
}
