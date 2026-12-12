import { decideExercise, type PlanChange } from "./rules";
import type { CoachDataSource } from "../types";

export async function buildPlan(source: CoachDataSource): Promise<PlanChange[]> {
  const [workouts, routines] = await Promise.all([
    source.getWorkouts(8),
    source.getRoutines(),
  ]);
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
