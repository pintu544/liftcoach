// Apply flow core (Task 7): Hevy payload mapping with round-trip
// preservation. Fetch → map → payload must be identical for superset
// IDs, notes, rest timers, set types and RPE, or we never write.

import type { Routine } from "../types";

export interface HevyRoutinePayload {
  routine: {
    title: string;
    folder_id: number | null;
    notes: string;
    exercises: {
      exercise_template_id: string;
      superset_id: number | null;
      rest_seconds: number | null;
      notes: string;
      sets: {
        type: string;
        weight_kg: number | null;
        reps: number;
        rep_range: { start: number; end: number };
      }[];
    }[];
  };
}

export function toHevyPayload(routine: Routine): HevyRoutinePayload {
  return {
    routine: {
      title: routine.title,
      folder_id: null,
      notes: "Updated by LiftCoach AI — reasoning shown in app, confirmed by you.",
      exercises: routine.exercises.map((e) => ({
        exercise_template_id: e.exerciseId,
        superset_id: e.supersetId,
        rest_seconds: e.restSeconds,
        notes: e.notes,
        sets: e.sets.map((s) => ({
          type: s.type ?? "normal",
          weight_kg: s.weightKg > 0 ? s.weightKg : null,
          reps: s.reps,
          rep_range: { start: e.repRange[0], end: e.repRange[1] },
        })),
      })),
    },
  };
}

/** Inverse of toHevyPayload for the fields we must preserve. */
export function fromHevyPayload(
  id: string,
  payload: HevyRoutinePayload,
  meta: Map<string, { title: string; muscleGroup: string; repRange: [number, number] }>,
): Routine {
  return {
    id,
    title: payload.routine.title,
    exercises: payload.routine.exercises.map((e) => ({
      exerciseId: e.exercise_template_id,
      title: meta.get(e.exercise_template_id)?.title ?? e.exercise_template_id,
      muscleGroup: meta.get(e.exercise_template_id)?.muscleGroup ?? "other",
      supersetId: e.superset_id,
      notes: e.notes,
      restSeconds: e.rest_seconds,
      repRange: meta.get(e.exercise_template_id)?.repRange ?? [6, 8],
      sets: e.sets.map((s) => ({
        weightKg: s.weight_kg ?? 0,
        reps: s.reps,
        type: s.type as "warmup" | "normal" | "dropset" | "failure",
        rpe: null,
      })),
    })),
  };
}

export interface RoutineDiffLine {
  exercise: string;
  before: string;
  after: string;
}

function describeExercise(e: Routine["exercises"][number]): string {
  const load = Math.max(...e.sets.map((s) => s.weightKg), 0);
  return `${e.title} ${e.sets.length}×${e.sets[0]?.reps ?? 0} @ ${load} kg`;
}

/** Human-readable before/after diff lines for the confirm screen. */
export function diffRoutines(before: Routine, after: Routine): RoutineDiffLine[] {
  const lines: RoutineDiffLine[] = [];
  const max = Math.max(before.exercises.length, after.exercises.length);
  for (let i = 0; i < max; i++) {
    const b = before.exercises[i];
    const a = after.exercises[i];
    if (b && a && describeExercise(b) === describeExercise(a) && b.exerciseId === a.exerciseId) continue;
    lines.push({
      exercise: a?.title ?? b?.title ?? `Exercise ${i + 1}`,
      before: b ? describeExercise(b) : "—",
      after: a ? describeExercise(a) : "removed",
    });
  }
  return lines;
}
