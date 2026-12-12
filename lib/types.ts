// Shared domain types. The demo data source and the real Hevy client
// both implement CoachDataSource, so routes/components never branch.

export interface ExerciseSet {
  weightKg: number;
  reps: number;
  type?: "warmup" | "normal" | "dropset" | "failure";
  rpe?: number | null;
}

export interface SessionExercise {
  exerciseId: string;
  title: string;
  muscleGroup: string;
  sets: ExerciseSet[];
}

export interface WorkoutSession {
  id: string;
  date: string; // ISO date
  title: string;
  exercises: SessionExercise[];
}

export interface RoutineExercise {
  exerciseId: string;
  title: string;
  muscleGroup: string;
  supersetId: number | null;
  notes: string;
  restSeconds: number | null;
  sets: ExerciseSet[];
  repRange: [number, number];
}

export interface Routine {
  id: string;
  title: string;
  exercises: RoutineExercise[];
}

export interface ExerciseTemplate {
  id: string;
  title: string;
  muscleGroup: string;
  equipment: string;
}

export interface CoachDataSource {
  getProfile(): Promise<{ username: string; unit: "kg" | "lb" }>;
  getWorkouts(weeks: number): Promise<WorkoutSession[]>;
  getRoutines(): Promise<Routine[]>;
  getTemplates(): Promise<ExerciseTemplate[]>;
  /** Demo simulates; real client updates in place (Task 7). */
  applyRoutine(routine: Routine): Promise<{ ok: boolean; simulated: boolean }>;
  /** Create a routine (starter routine, explicit consent only). */
  createRoutine?(routine: Routine): Promise<{ ok: boolean; simulated: boolean; id?: string }>;
}
