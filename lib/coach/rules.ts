// Deterministic coaching rules. Pure, no I/O, unit-tested.
// The AI never invents weights or reps: every number here is computed
// from logged history, and AI text gets numbers injected from code.

import type { RoutineExercise, WorkoutSession } from "../types";

export type ExerciseState =
  | "progress" // all sets at top of rep range -> add load
  | "plateau-hold" // first stall -> hold load, retry
  | "plateau-deload" // stall persisted -> deload 10%
  | "regression" // load dropped vs previous best -> rebuild
  | "missed-week" // gap >= 10 days -> repeat last week
  | "build-reps"; // normal double progression, add a rep

export interface ExerciseDecision {
  exerciseId: string;
  title: string;
  state: ExerciseState;
  currentLoadKg: number;
  targetLoadKg: number;
  targetReps: number;
  repRange: [number, number];
  evidence: string; // data seen, exact numbers
  rule: string; // rule applied
}

export interface PlanChange extends ExerciseDecision {
  routineId: string;
  routineTitle: string;
}

/** Round to the smallest plate increment available (2.5 kg total). */
export function plateRound(kg: number, increment = 2.5): number {
  return Math.round(kg / increment) * increment;
}

export function toDisplay(kg: number, unit: "kg" | "lb"): number {
  return unit === "kg" ? kg : Math.round(kg * 2.20462 * 2) / 2;
}

interface SessionPoint {
  date: string;
  topLoadKg: number;
  totalRepsAtTop: number;
  sets: number;
  allSetsAtRepTop: boolean;
}

/** Extract per-session performance for one exercise, oldest first. */
export function exerciseHistory(
  workouts: WorkoutSession[],
  exerciseId: string,
  repTop: number,
): SessionPoint[] {
  const points: SessionPoint[] = [];
  for (const w of [...workouts].sort((a, b) => a.date.localeCompare(b.date))) {
    const ex = w.exercises.find((e) => e.exerciseId === exerciseId);
    if (!ex) continue;
    const working = ex.sets.filter((s) => s.type !== "warmup");
    if (!working.length) continue;
    const topLoadKg = Math.max(...working.map((s) => s.weightKg));
    points.push({
      date: w.date,
      topLoadKg,
      totalRepsAtTop: working
        .filter((s) => s.weightKg === topLoadKg)
        .reduce((n, s) => n + s.reps, 0),
      sets: working.length,
      allSetsAtRepTop: working.every((s) => s.reps >= repTop),
    });
  }
  return points;
}

const DAY = 86_400_000;

export function decideExercise(
  exercise: RoutineExercise,
  workouts: WorkoutSession[],
  now = new Date(),
): ExerciseDecision {
  const [repLow, repTop] = exercise.repRange;
  const routineLoad = Math.max(...exercise.sets.map((s) => s.weightKg), 0);
  const history = exerciseHistory(workouts, exercise.exerciseId, repTop);
  const base = {
    exerciseId: exercise.exerciseId,
    title: exercise.title,
    repRange: exercise.repRange,
  };

  if (!history.length) {
    return {
      ...base,
      state: "build-reps",
      currentLoadKg: routineLoad,
      targetLoadKg: routineLoad,
      targetReps: repLow,
      evidence: `No logged sessions yet; routine load ${routineLoad} kg.`,
      rule: "Cold start: start at routine load, bottom of rep range.",
    };
  }

  const last = history[history.length - 1];
  const gapDays = Math.floor((now.getTime() - Date.parse(last.date)) / DAY);
  const load = last.topLoadKg;

  // Missed week: repeat last week exactly.
  if (gapDays >= 10) {
    return {
      ...base,
      state: "missed-week",
      currentLoadKg: load,
      targetLoadKg: load,
      targetReps: repLow,
      evidence: `Last session ${last.date} (${gapDays} days ago) at ${load} kg.`,
      rule: "Missed week (>=10 days): repeat last week's load.",
    };
  }

  // Progression readiness: every set hit the top of the range.
  if (last.allSetsAtRepTop) {
    const target = plateRound(load + (load >= 60 ? 2.5 : 2.5));
    return {
      ...base,
      state: "progress",
      currentLoadKg: load,
      targetLoadKg: target,
      targetReps: repLow,
      evidence: `All ${last.sets} sets hit ${repTop} reps at ${load} kg on ${last.date}.`,
      rule: "Double progression: top of rep range on every set -> +2.5 kg, reset reps.",
    };
  }

  // Regression: latest top load below the best of the prior 3 sessions.
  const prior = history.slice(-4, -1);
  const priorBest = prior.length ? Math.max(...prior.map((p) => p.topLoadKg)) : load;
  if (load < priorBest) {
    return {
      ...base,
      state: "regression",
      currentLoadKg: load,
      targetLoadKg: load,
      targetReps: repTop,
      evidence: `Top load fell to ${load} kg from ${priorBest} kg best in prior sessions.`,
      rule: "Regression: hold current load, rebuild reps to top of range before adding weight.",
    };
  }

  // Plateau: same top load and no rep progress across last 3 sessions.
  const last3 = history.slice(-3);
  const stalled =
    last3.length === 3 &&
    last3.every((p) => p.topLoadKg === load) &&
    last3[2].totalRepsAtTop <= last3[0].totalRepsAtTop;
  if (stalled) {
    // Hold once, then deload: if the 3 sessions before also stalled at
    // this load, the hold already happened.
    const prev3 = history.slice(-6, -3);
    const heldAlready =
      prev3.length === 3 && prev3.every((p) => p.topLoadKg === load);
    if (heldAlready) {
      const target = plateRound(load * 0.9);
      return {
        ...base,
        state: "plateau-deload",
        currentLoadKg: load,
        targetLoadKg: target,
        targetReps: repTop,
        evidence: `Stuck at ${load} kg for 6 sessions with no rep progress.`,
        rule: "Plateau persisted after hold: deload 10% and rebuild.",
      };
    }
    return {
      ...base,
      state: "plateau-hold",
      currentLoadKg: load,
      targetLoadKg: load,
      targetReps: repTop,
      evidence: `Same ${load} kg top load, no rep progress across last 3 sessions (${last3.map((p) => p.totalRepsAtTop).join("/")} reps at top load).`,
      rule: "Plateau: hold load once and retry for reps before deloading.",
    };
  }

  return {
    ...base,
    state: "build-reps",
    currentLoadKg: load,
    targetLoadKg: load,
    targetReps: Math.min(repTop, repLow + 1),
    evidence: `Last session ${last.date}: ${load} kg, ${last.totalRepsAtTop} reps at top load, range ${repLow}-${repTop} not yet topped.`,
    rule: "Double progression: same load, add reps toward top of range.",
  };
}

/**
 * Derive a starting load for a swapped-in exercise from related-lift
 * history: same muscle group best load scaled by a conservative factor,
 * plate-rounded. Never invented by the AI.
 */
export function deriveSwapLoad(
  muscleGroup: string,
  workouts: WorkoutSession[],
  factor = 0.7,
): { loadKg: number; basedOn: string } {
  let best = 0;
  let basedOn = "no related history";
  for (const w of workouts) {
    for (const ex of w.exercises) {
      if (ex.muscleGroup !== muscleGroup) continue;
      for (const s of ex.sets) {
        if (s.type !== "warmup" && s.weightKg > best) {
          best = s.weightKg;
          basedOn = `${ex.title} ${s.weightKg} kg on ${w.date}`;
        }
      }
    }
  }
  if (!best) return { loadKg: 10, basedOn };
  return { loadKg: plateRound(best * factor), basedOn };
}

/** Validate a proposed plan against hard rule limits. */
export function checkRules(changes: ExerciseDecision[]): string[] {
  const violations: string[] = [];
  for (const c of changes) {
    if (c.currentLoadKg > 0 && c.targetLoadKg > c.currentLoadKg * 1.1) {
      violations.push(`${c.title}: jump over 10% (${c.currentLoadKg} -> ${c.targetLoadKg} kg)`);
    }
    if (c.targetLoadKg < 0) violations.push(`${c.title}: negative load`);
    if (c.targetReps < 1 || c.targetReps > 30) {
      violations.push(`${c.title}: reps out of range (${c.targetReps})`);
    }
  }
  return violations;
}
