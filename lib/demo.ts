import type {
  CoachDataSource,
  ExerciseTemplate,
  Routine,
  WorkoutSession,
} from "./types";

// 8-week sample dataset: squat progressing, bench plateaued,
// deadlift returning after a missed week. Dates are generated relative
// to today so the demo always reads as "this week".

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

function sets(load: number, reps: number[]) {
  return reps.map((r) => ({ weightKg: load, reps: r }));
}

function buildWorkouts(): WorkoutSession[] {
  const out: WorkoutSession[] = [];
  // Squat: steady progress 80 -> 95 kg over 7 weeks, topped range last time.
  const squatLoads = [80, 82.5, 85, 87.5, 90, 92.5, 95];
  squatLoads.forEach((load, i) => {
    const last = i === squatLoads.length - 1;
    out.push({
      id: `legs-${i}`,
      date: daysAgo(49 - i * 7),
      title: "Legs",
      exercises: [
        {
          exerciseId: "squat",
          title: "Squat",
          muscleGroup: "quadriceps",
          sets: sets(load, last ? [8, 8, 8] : [8, 7, 7]),
        },
        {
          exerciseId: "rdl",
          title: "Romanian Deadlift",
          muscleGroup: "hamstrings",
          sets: sets(70 + i * 2.5, [10, 9, 8]),
        },
      ],
    });
  });
  // Bench: plateaued at 60 kg, same reps for 3+ sessions.
  for (let i = 0; i < 6; i++) {
    out.push({
      id: `push-${i}`,
      date: daysAgo(42 - i * 7),
      title: "Push",
      exercises: [
        {
          exerciseId: "bench",
          title: "Bench Press",
          muscleGroup: "chest",
          sets: sets(60, [7, 6, 6]),
        },
        {
          exerciseId: "ohp",
          title: "Overhead Press",
          muscleGroup: "shoulders",
          sets: sets(35, [8, 7, 6]),
        },
        {
          exerciseId: "incline-db",
          title: "Incline Dumbbell Press",
          muscleGroup: "chest",
          sets: sets(24, [10, 10, 9]),
        },
      ],
    });
  }
  // Deadlift: last session 14 days ago -> missed week.
  out.push({
    id: "pull-old",
    date: daysAgo(21),
    title: "Pull",
    exercises: [
      { exerciseId: "deadlift", title: "Deadlift", muscleGroup: "back", sets: sets(120, [5, 5, 5]) },
      { exerciseId: "row", title: "Barbell Row", muscleGroup: "back", sets: sets(60, [10, 9, 8]) },
    ],
  });
  out.push({
    id: "pull-last",
    date: daysAgo(14),
    title: "Pull",
    exercises: [
      { exerciseId: "deadlift", title: "Deadlift", muscleGroup: "back", sets: sets(122.5, [5, 5, 4]) },
      { exerciseId: "row", title: "Barbell Row", muscleGroup: "back", sets: sets(62.5, [10, 9, 9]) },
    ],
  });
  return out;
}

const ROUTINES: Routine[] = [
  {
    id: "push",
    title: "Push",
    exercises: [
      { exerciseId: "bench", title: "Bench Press", muscleGroup: "chest", supersetId: null, notes: "", restSeconds: 120, repRange: [6, 8], sets: sets(60, [8, 8, 8]) },
      { exerciseId: "ohp", title: "Overhead Press", muscleGroup: "shoulders", supersetId: null, notes: "", restSeconds: 90, repRange: [6, 8], sets: sets(35, [8, 8, 8]) },
      { exerciseId: "incline-db", title: "Incline Dumbbell Press", muscleGroup: "chest", supersetId: null, notes: "", restSeconds: 90, repRange: [8, 12], sets: sets(24, [12, 12, 12]) },
    ],
  },
  {
    id: "pull",
    title: "Pull",
    exercises: [
      { exerciseId: "deadlift", title: "Deadlift", muscleGroup: "back", supersetId: null, notes: "", restSeconds: 180, repRange: [3, 5], sets: sets(122.5, [5, 5, 5]) },
      { exerciseId: "row", title: "Barbell Row", muscleGroup: "back", supersetId: null, notes: "", restSeconds: 90, repRange: [8, 12], sets: sets(62.5, [12, 12, 12]) },
    ],
  },
  {
    id: "legs",
    title: "Legs",
    exercises: [
      { exerciseId: "squat", title: "Squat", muscleGroup: "quadriceps", supersetId: null, notes: "", restSeconds: 180, repRange: [6, 8], sets: sets(95, [8, 8, 8]) },
      { exerciseId: "rdl", title: "Romanian Deadlift", muscleGroup: "hamstrings", supersetId: null, notes: "", restSeconds: 120, repRange: [8, 12], sets: sets(85, [12, 12, 12]) },
    ],
  },
];

const TEMPLATES: ExerciseTemplate[] = [
  { id: "bench", title: "Bench Press", muscleGroup: "chest", equipment: "barbell" },
  { id: "incline-db", title: "Incline Dumbbell Press", muscleGroup: "chest", equipment: "dumbbell" },
  { id: "cable-fly", title: "Cable Fly", muscleGroup: "chest", equipment: "cable" },
  { id: "machine-chest", title: "Machine Chest Press", muscleGroup: "chest", equipment: "machine" },
  { id: "ohp", title: "Overhead Press", muscleGroup: "shoulders", equipment: "barbell" },
  { id: "db-shoulder", title: "Dumbbell Shoulder Press", muscleGroup: "shoulders", equipment: "dumbbell" },
  { id: "lateral-raise", title: "Lateral Raise", muscleGroup: "shoulders", equipment: "dumbbell" },
  { id: "squat", title: "Squat", muscleGroup: "quadriceps", equipment: "barbell" },
  { id: "leg-press", title: "Leg Press", muscleGroup: "quadriceps", equipment: "machine" },
  { id: "deadlift", title: "Deadlift", muscleGroup: "back", equipment: "barbell" },
  { id: "row", title: "Barbell Row", muscleGroup: "back", equipment: "barbell" },
  { id: "lat-pulldown", title: "Lat Pulldown", muscleGroup: "back", equipment: "cable" },
  { id: "rdl", title: "Romanian Deadlift", muscleGroup: "hamstrings", equipment: "barbell" },
  { id: "leg-curl", title: "Lying Leg Curl", muscleGroup: "hamstrings", equipment: "machine" },
  { id: "seated-row", title: "Seated Cable Row", muscleGroup: "back", equipment: "cable" },
  { id: "db-rdl", title: "Dumbbell Romanian Deadlift", muscleGroup: "hamstrings", equipment: "dumbbell" },
];

export const demoSource: CoachDataSource = {
  async getProfile() {
    return { username: "demo-lifter", unit: "kg" as const };
  },
  async getWorkouts() {
    return buildWorkouts();
  },
  async getRoutines() {
    return ROUTINES;
  },
  async getTemplates() {
    return TEMPLATES;
  },
  async applyRoutine() {
    return { ok: true, simulated: true };
  },
  async createRoutine() {
    return { ok: true, simulated: true, id: "demo-starter" };
  },
};
