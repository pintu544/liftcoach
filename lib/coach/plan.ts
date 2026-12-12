import { decideExercise, type PlanChange } from "./rules";
import type { CoachDataSource, Routine, WorkoutSession } from "../types";

/** Pure plan computation from already-fetched data (no extra API calls). */
export function planFrom(workouts: WorkoutSession[], routines: Routine[]): PlanChange[] {
  const changes: PlanChange[] = [];
  for (const routine of routines) {
    for (const exercise of routine.exercises) {
      changes.push({
        ...decideExercise(exercise, workouts),
        routineId: routine.id,
        routineTitle: routine.title,
      });
    }
  }
  return changes;
}

export async function buildPlan(source: CoachDataSource): Promise<PlanChange[]> {
  const [workouts, routines] = await Promise.all([
    source.getWorkouts(8),
    source.getRoutines(),
  ]);
  return planFrom(workouts, routines);
}
