import { NextResponse } from "next/server";
import { currentUserId } from "@/lib/session";
import { getAccessToken, saveSnapshot } from "@/lib/db";
import { hevySource } from "@/lib/hevy";
import { routineFingerprint } from "@/lib/coach/agent";
import { diffRoutines } from "@/lib/coach/apply";
import type { Routine } from "@/lib/types";
import { rateLimited } from "@/lib/rate-limit";
import { checkRules } from "@/lib/coach/rules";

// Confirm-and-apply (Task 7). Re-fetches routines immediately before
// writing; if a routine changed since the proposal, abort with a fresh
// diff (stale-write guard). Snapshots the previous version for undo.
export async function POST(req: Request) {
  if (rateLimited(req, 20)) return NextResponse.json({ error: "Rate limited — try again in a minute." }, { status: 429 });
  const userId = await currentUserId();
  const token = userId ? await getAccessToken(userId) : null;
  if (!userId || !token) return NextResponse.json({ error: "Connect Hevy first." }, { status: 401 });
  const { routines, baseFingerprints } = (await req.json().catch(() => ({}))) as {
    routines?: Routine[];
    baseFingerprints?: Record<string, string>;
  };
  if (!routines?.length) return NextResponse.json({ error: "Nothing to apply." }, { status: 400 });

  const source = hevySource(token);
  const current = await source.getRoutines();
  const applied: { routineId: string; title: string; snapshotId: number }[] = [];

  for (const proposed of routines) {
    const live = current.find((r) => r.id === proposed.id);
    if (!live) {
      return NextResponse.json(
        { error: `Routine "${proposed.title}" no longer exists in Hevy. Nothing was written.` },
        { status: 409 },
      );
    }
    if (baseFingerprints?.[proposed.id] &&
        routineFingerprint(live) !== baseFingerprints[proposed.id]) {
      return NextResponse.json(
        {
          error: `"${proposed.title}" changed in Hevy since this proposal was made. Nothing was written — review the fresh diff.`,
          freshDiff: diffRoutines(live, proposed),
        },
        { status: 409 },
      );
    }
  }
  // Server-side rule gate: never trust client-sent loads blindly.
  for (const proposed of routines) {
    const live = current.find((r) => r.id === proposed.id)!;
    const violations = checkRules(proposed.exercises.map((e) => {
      const before = live.exercises.find((x) => x.exerciseId === e.exerciseId);
      return {
        exerciseId: e.exerciseId, title: e.title, state: "build-reps" as const,
        currentLoadKg: before ? Math.max(...before.sets.map((x) => x.weightKg), 0) : 0,
        targetLoadKg: Math.max(...e.sets.map((x) => x.weightKg), 0),
        targetReps: e.sets[0]?.reps ?? 1, repRange: e.repRange,
        evidence: "", rule: "",
      };
    }));
    if (violations.length) {
      return NextResponse.json(
        { error: `Proposal rejected by rule check: ${violations.join("; ")}. Nothing was written.` },
        { status: 422 },
      );
    }
  }
  for (const proposed of routines) {
    const live = current.find((r) => r.id === proposed.id)!;
    try {
      const snapshotId = await saveSnapshot(
        userId, proposed.id, live, routineFingerprint(proposed),
      );
      await source.applyRoutine(proposed);
      applied.push({ routineId: proposed.id, title: proposed.title, snapshotId });
    } catch {
      return NextResponse.json(
        {
          error: applied.length
            ? `Hevy failed while writing "${proposed.title}". Already written: ${applied.map((a) => a.title).join(", ")} — undo is available for those.`
            : `Hevy failed while writing "${proposed.title}". Nothing was written.`,
          applied,
        },
        { status: 502 },
      );
    }
  }
  return NextResponse.json({ applied, simulated: false });
}
