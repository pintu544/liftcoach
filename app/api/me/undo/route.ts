import { NextResponse } from "next/server";
import { rateLimited } from "@/lib/rate-limit";
import { currentUserId } from "@/lib/session";
import { getAccessToken, latestSnapshot } from "@/lib/db";
import { hevySource } from "@/lib/hevy";
import { routineFingerprint } from "@/lib/coach/agent";
import type { Routine } from "@/lib/types";

// One-action undo: restore the snapshotted previous version. Warns if
// the routine changed after apply (fingerprint mismatch) unless forced.
export async function POST(req: Request) {
  if (rateLimited(req, 20)) return NextResponse.json({ error: "Rate limited — try again in a minute." }, { status: 429 });
  const userId = await currentUserId();
  const token = userId ? await getAccessToken(userId) : null;
  if (!userId || !token) return NextResponse.json({ error: "Connect Hevy first." }, { status: 401 });
  const { routineId, force } = await req.json().catch(() => ({}));
  if (!routineId) return NextResponse.json({ error: "routineId required." }, { status: 400 });
  const snap = await latestSnapshot(userId, routineId);
  if (!snap) return NextResponse.json({ error: "No snapshot to undo to." }, { status: 404 });
  const source = hevySource(token);
  const live = (await source.getRoutines()).find((r) => r.id === routineId);
  if (live && routineFingerprint(live) !== snap.afterFingerprint && !force) {
    return NextResponse.json(
      { warning: "This routine changed in Hevy after LiftCoach applied. Undo would overwrite those changes.", needsForce: true },
      { status: 409 },
    );
  }
  await source.applyRoutine(snap.before as Routine);
  return NextResponse.json({ undone: routineId });
}
