import { NextResponse } from "next/server";
import { currentUserId } from "@/lib/session";
import { getAccessToken, saveSnapshot } from "@/lib/db";
import { hevySource } from "@/lib/hevy";
import { routineFingerprint } from "@/lib/coach/agent";
import { diffRoutines } from "@/lib/coach/apply";
import type { Routine } from "@/lib/types";

// Confirm-and-apply (Task 7). Re-fetches routines immediately before
// writing; if a routine changed since the proposal, abort with a fresh
// diff (stale-write guard). Snapshots the previous version for undo.
export async function POST(req: Request) {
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
  for (const proposed of routines) {
    const live = current.find((r) => r.id === proposed.id)!;
    const snapshotId = await saveSnapshot(
      userId, proposed.id, live, routineFingerprint(proposed),
    );
    await source.applyRoutine(proposed);
    applied.push({ routineId: proposed.id, title: proposed.title, snapshotId });
  }
  return NextResponse.json({ applied, simulated: false });
}
