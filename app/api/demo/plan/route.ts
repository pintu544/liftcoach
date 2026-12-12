import { NextResponse } from "next/server";
import { demoSource } from "@/lib/demo";
import { buildPlan } from "@/lib/coach/plan";
import { explainChanges } from "@/lib/coach/explain";
import { rateLimited } from "@/lib/rate-limit";

export async function GET(req: Request) {
  const changes = await buildPlan(demoSource);
  const explanations = rateLimited(req)
    ? changes.map((c) => `${c.evidence} ${c.rule}`)
    : await explainChanges(changes);
  return NextResponse.json({
    demo: true,
    changes: changes.map((c, i) => ({ ...c, explanation: explanations[i] })),
  });
}
