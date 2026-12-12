import { NextResponse } from "next/server";
import { demoSource } from "@/lib/demo";
import { diffRoutines } from "@/lib/coach/apply";
import type { Routine } from "@/lib/types";

// Simulated write-back for the demo, same confirm contract as /me:
// caller sends proposed routines, gets diff + simulated result + undo
// snapshot echo. Nothing real is written.
export async function POST(req: Request) {
  const { routines } = (await req.json().catch(() => ({}))) as { routines?: Routine[] };
  const current = await demoSource.getRoutines();
  const targets = routines?.length ? routines : current;
  const results = [];
  for (const proposed of targets) {
    const live = current.find((r) => r.id === proposed.id) ?? proposed;
    results.push({
      routineId: proposed.id,
      title: proposed.title,
      diff: diffRoutines(live, proposed),
      snapshot: live,
      ...(await demoSource.applyRoutine(proposed)),
    });
  }
  return NextResponse.json({ applied: results, simulated: true });
}
