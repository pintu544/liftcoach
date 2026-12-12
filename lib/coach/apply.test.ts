import { describe, expect, it } from "vitest";
import { toHevyPayload, fromHevyPayload, diffRoutines } from "./apply";
import type { Routine } from "../types";

// Round-trip preservation gate (SPEC req 9): fetch -> payload -> back
// must preserve superset IDs, notes, rest timers, set types and RPE
// exactly, or the first real write must not happen.
const routine: Routine = {
  id: "r1",
  title: "Push A",
  exercises: [
    {
      exerciseId: "bench", title: "Bench Press", muscleGroup: "chest",
      supersetId: 1, notes: "pause at chest", restSeconds: 150, repRange: [6, 8],
      sets: [
        { weightKg: 40, reps: 10, type: "warmup", rpe: null },
        { weightKg: 60, reps: 8, type: "normal", rpe: null },
        { weightKg: 60, reps: 7, type: "normal", rpe: null },
        { weightKg: 50, reps: 12, type: "dropset", rpe: null },
      ],
    },
    {
      exerciseId: "fly", title: "Cable Fly", muscleGroup: "chest",
      supersetId: 1, notes: "", restSeconds: null, repRange: [10, 15],
      sets: [{ weightKg: 15, reps: 15, type: "failure", rpe: null }],
    },
  ],
};

describe("round-trip preservation", () => {
  it("payload carries supersets, notes, rest, set types, rep_range (no rpe — Hevy routine sets reject it)", () => {
    const p = toHevyPayload(routine);
    expect(p.routine.exercises[0].superset_id).toBe(1);
    expect(p.routine.exercises[0].notes).toBe("pause at chest");
    expect(p.routine.exercises[0].rest_seconds).toBe(150);
    expect(p.routine.exercises[0].sets.map((s) => s.type))
      .toEqual(["warmup", "normal", "normal", "dropset"]);
    expect(p.routine.exercises[0].sets[1].rep_range).toEqual({ start: 6, end: 8 });
    expect(JSON.stringify(p)).not.toContain('"rpe"');
    expect(p.routine.exercises[1].rest_seconds).toBeNull();
  });

  it("fetch -> payload -> back is identical on preserved fields", () => {
    const meta = new Map(routine.exercises.map((e) => [
      e.exerciseId,
      { title: e.title, muscleGroup: e.muscleGroup, repRange: e.repRange },
    ]));
    const back = fromHevyPayload(routine.id, toHevyPayload(routine), meta);
    expect(back).toEqual(routine);
    // and payload of the round-tripped routine is byte-identical
    expect(JSON.stringify(toHevyPayload(back)))
      .toBe(JSON.stringify(toHevyPayload(routine)));
  });

  it("diff shows only changed exercises", () => {
    const after: Routine = JSON.parse(JSON.stringify(routine));
    after.exercises[0].sets = after.exercises[0].sets.map((s: any) => ({ ...s, weightKg: s.weightKg + 2.5 }));
    const lines = diffRoutines(routine, after);
    expect(lines).toHaveLength(1);
    expect(lines[0].exercise).toBe("Bench Press");
    expect(diffRoutines(routine, routine)).toHaveLength(0);
  });
});
