import { NextResponse } from "next/server";
import { rateLimited } from "@/lib/rate-limit";
import { currentUserId } from "@/lib/session";
import { getAccessToken } from "@/lib/db";
import { hevySource } from "@/lib/hevy";
import type { Routine } from "@/lib/types";

// Starter routine creation — explicit confirm button only, never auto.
// Picks real Hevy templates by title so IDs are valid for the account.
const STARTER: { title: string; loadKg: number; reps: number }[] = [
  { title: "Squat (Barbell)", loadKg: 40, reps: 8 },
  { title: "Bench Press (Barbell)", loadKg: 30, reps: 8 },
  { title: "Bent Over Row (Barbell)", loadKg: 30, reps: 10 },
];

export async function POST(req: Request) {
  if (rateLimited(req, 20)) return NextResponse.json({ error: "Rate limited — try again in a minute." }, { status: 429 });
  const userId = await currentUserId();
  const token = userId ? await getAccessToken(userId) : null;
  if (!token) return NextResponse.json({ error: "Connect Hevy first." }, { status: 401 });
  const source = hevySource(token);
  const templates = await source.getTemplates();
  const exercises = STARTER.map((s) => {
    const t = templates.find((x) => x.title.toLowerCase() === s.title.toLowerCase())
      ?? templates.find((x) => x.title.toLowerCase().includes(s.title.split(" ")[0].toLowerCase()));
    return t ? { t, ...s } : null;
  }).filter(Boolean) as { t: (typeof templates)[number]; loadKg: number; reps: number }[];
  if (!exercises.length) {
    return NextResponse.json({ error: "Could not find starter exercise templates in Hevy." }, { status: 502 });
  }
  const routine: Routine = {
    id: "starter",
    title: "LiftCoach Starter",
    exercises: exercises.map(({ t, loadKg, reps }) => ({
      exerciseId: t.id,
      title: t.title,
      muscleGroup: t.muscleGroup,
      supersetId: null,
      notes: "Created by LiftCoach AI — adjust loads to your level.",
      restSeconds: 120,
      repRange: [reps - 2, reps] as [number, number],
      sets: [0, 1, 2].map(() => ({ weightKg: loadKg, reps, type: "normal" as const, rpe: null })),
    })),
  };
  const result = await source.createRoutine!(routine);
  return NextResponse.json({ created: true, ...result });
}
