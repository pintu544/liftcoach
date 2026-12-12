import { NextResponse } from "next/server";
import { demoSource } from "@/lib/demo";
import { checkRules, deriveSwapLoad } from "@/lib/coach/rules";
import { chat } from "@/lib/llm";
import { rateLimited } from "@/lib/rate-limit";

// Demo adjustment: judge types a free-text request (e.g. "my shoulder
// hurts, swap overhead press"). Steps are shown; the swap load is
// derived by rules from related-lift history, never invented by AI.
// The full tool-using agent lands in Task 6.

export async function POST(req: Request) {
  if (rateLimited(req)) {
    return NextResponse.json({ error: "Rate limited — try again in a minute." }, { status: 429 });
  }
  const { request } = await req.json().catch(() => ({ request: "" }));
  if (!request || typeof request !== "string") {
    return NextResponse.json({ error: "Tell the coach what to adjust." }, { status: 400 });
  }

  const [routines, templates, workouts] = await Promise.all([
    demoSource.getRoutines(),
    demoSource.getTemplates(),
    demoSource.getWorkouts(8),
  ]);
  const steps: string[] = [`Read request: "${request}"`];

  // Find the exercise the user wants changed: match title words.
  const lower = request.toLowerCase();
  const allExercises = routines.flatMap((r) =>
    r.exercises.map((e) => ({ ...e, routineTitle: r.title })),
  );
  const target =
    [...allExercises]
      .map((e) => ({
        e,
        score: e.title
          .toLowerCase()
          .split(" ")
          .filter((w) => w.length > 3 && lower.includes(w)).length,
      }))
      .sort((a, b) => b.score - a.score)
      .find((x) => x.score > 0)?.e ?? allExercises[0];
  steps.push(`Identified exercise to change: ${target.title} (${target.routineTitle})`);

  const noBarbell = /no barbell|dumbbell|machine|cable/.test(lower);
  const candidates = templates.filter(
    (t) =>
      t.muscleGroup === target.muscleGroup &&
      t.id !== target.exerciseId &&
      (!noBarbell || t.equipment !== "barbell"),
  );
  steps.push(
    `Searched ${target.muscleGroup} templates${noBarbell ? " without barbell" : ""}: ${candidates.map((c) => c.title).join(", ") || "none"}`,
  );
  if (!candidates.length) {
    return NextResponse.json({ steps, proposal: null, message: "No suitable swap found." });
  }

  const pick = candidates[0];
  const derived = deriveSwapLoad(target.muscleGroup, workouts);
  steps.push(`Derived starting load from history (${derived.basedOn}): ${derived.loadKg} kg`);

  const violations = checkRules([
    {
      exerciseId: pick.id,
      title: pick.title,
      state: "build-reps",
      currentLoadKg: derived.loadKg,
      targetLoadKg: derived.loadKg,
      targetReps: target.repRange[0],
      repRange: target.repRange,
      evidence: derived.basedOn,
      rule: "swap",
    },
  ]);
  steps.push(violations.length ? `Rule check failed: ${violations.join("; ")}` : "Rule check passed");

  const aiNote = await chat([
    {
      role: "system",
      content:
        "You are a strength coach. In one short sentence, explain this swap. Use only the numbers given.",
    },
    {
      role: "user",
      content: `Swap ${target.title} for ${pick.title} at ${derived.loadKg} kg x ${target.repRange[0]} reps because: ${request}`,
    },
  ]);

  return NextResponse.json({
    steps,
    proposal: {
      from: target.title,
      to: pick.title,
      loadKg: derived.loadKg,
      reps: target.repRange[0],
      basedOn: derived.basedOn,
      note: aiNote ?? `Swap ${target.title} for ${pick.title} at ${derived.loadKg} kg — derived from your ${derived.basedOn}.`,
    },
  });
}
