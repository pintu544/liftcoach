import { describe, expect, it } from "vitest";
import {
  checkRules,
  decideExercise,
  deriveSwapLoad,
  plateRound,
} from "./rules";
import type { RoutineExercise, WorkoutSession } from "../types";

const bench: RoutineExercise = {
  exerciseId: "bench",
  title: "Bench Press",
  muscleGroup: "chest",
  supersetId: null,
  notes: "",
  restSeconds: 120,
  repRange: [6, 8],
  sets: [{ weightKg: 60, reps: 8 }, { weightKg: 60, reps: 8 }, { weightKg: 60, reps: 8 }],
};

function session(date: string, load: number, reps: number[]): WorkoutSession {
  return {
    id: date,
    date,
    title: "Push",
    exercises: [{
      exerciseId: "bench",
      title: "Bench Press",
      muscleGroup: "chest",
      sets: reps.map((r) => ({ weightKg: load, reps: r })),
    }],
  };
}

const NOW = new Date("2026-12-12T00:00:00Z");

describe("plateRound", () => {
  it("rounds to 2.5 kg increments", () => {
    expect(plateRound(61)).toBe(60);
    expect(plateRound(61.3)).toBe(62.5);
    expect(plateRound(54)).toBe(55);
  });
});

describe("decideExercise", () => {
  it("progresses when all sets hit top of range", () => {
    const d = decideExercise(bench, [session("2026-12-10", 60, [8, 8, 8])], NOW);
    expect(d.state).toBe("progress");
    expect(d.targetLoadKg).toBe(62.5);
    expect(d.targetReps).toBe(6);
  });

  it("builds reps when range not topped", () => {
    const d = decideExercise(bench, [session("2026-12-10", 60, [8, 7, 6])], NOW);
    expect(d.state).toBe("build-reps");
    expect(d.targetLoadKg).toBe(60);
  });

  it("holds once on plateau, then deloads if it persists", () => {
    const stalled = [
      session("2026-11-25", 60, [7, 6, 6]),
      session("2026-12-02", 60, [7, 6, 6]),
      session("2026-12-09", 60, [7, 6, 6]),
    ];
    const hold = decideExercise(bench, stalled, NOW);
    expect(hold.state).toBe("plateau-hold");
    expect(hold.targetLoadKg).toBe(60);

    const persisted = [
      session("2026-11-04", 60, [7, 6, 6]),
      session("2026-11-11", 60, [7, 6, 6]),
      session("2026-11-18", 60, [7, 6, 6]),
      ...stalled,
    ];
    const deload = decideExercise(bench, persisted, NOW);
    expect(deload.state).toBe("plateau-deload");
    expect(deload.targetLoadKg).toBe(55); // 60 * 0.9 = 54 -> plate 55
  });

  it("repeats last week after a missed week", () => {
    const d = decideExercise(bench, [session("2026-11-20", 60, [8, 8, 8])], NOW);
    expect(d.state).toBe("missed-week");
    expect(d.targetLoadKg).toBe(60);
  });

  it("flags regression when load drops", () => {
    const d = decideExercise(bench, [
      session("2026-12-03", 65, [6, 6, 5]),
      session("2026-12-10", 60, [7, 7, 6]),
    ], NOW);
    expect(d.state).toBe("regression");
    expect(d.targetLoadKg).toBe(60);
  });

  it("cold start uses routine load", () => {
    const d = decideExercise(bench, [], NOW);
    expect(d.targetLoadKg).toBe(60);
    expect(d.targetReps).toBe(6);
  });
});

describe("deriveSwapLoad", () => {
  it("derives from related lift history, plate-rounded", () => {
    const history = [session("2026-12-10", 80, [8, 8, 8])];
    const r = deriveSwapLoad("chest", history);
    expect(r.loadKg).toBe(55); // 80 * 0.7 = 56 -> 55
    expect(r.basedOn).toContain("Bench Press");
  });
  it("falls back conservatively with no history", () => {
    expect(deriveSwapLoad("back", []).loadKg).toBe(10);
  });
});

describe("checkRules", () => {
  it("rejects jumps over 10%", () => {
    const bad = decideExercise(bench, [session("2026-12-10", 60, [8, 8, 8])], NOW);
    bad.targetLoadKg = 80;
    expect(checkRules([bad]).length).toBe(1);
  });
});
