import { toHevyPayload } from "./coach/apply";
import type {
  CoachDataSource,
  ExerciseTemplate,
  Routine,
  WorkoutSession,
} from "./types";

// Real Hevy API client behind the same interface as the demo source.
// Server-only: tokens never reach the client bundle.

const HEVY_API = "https://api.hevyapp.com";

interface HevySet {
  weight_kg: number | null;
  reps: number | null;
  type?: string;
  rpe?: number | null;
  rep_range?: { start: number; end: number } | null;
}

function mapSets(sets: HevySet[] = []) {
  // Keep bodyweight/duration sets (weight_kg null) as 0 kg so a write-back
  // never silently deletes them from the user's routine.
  return sets
    .filter((s) => s.reps != null || s.weight_kg != null)
    .map((s) => ({
      weightKg: s.weight_kg ?? 0,
      reps: s.reps ?? 0,
      type: (s.type as "warmup" | "normal" | "dropset" | "failure") ?? "normal",
      rpe: s.rpe ?? null,
    }));
}

/** Hevy template payloads carry no equipment field; derive from title. */
export function equipmentFromTitle(title: string): string {
  const t = title.toLowerCase();
  for (const eq of ["barbell", "dumbbell", "kettlebell", "cable", "machine", "band", "bodyweight"]) {
    if (t.includes(eq)) return eq;
  }
  if (/push up|pull up|chin up|dip|plank|crunch/.test(t)) return "bodyweight";
  return "other";
}

export function hevySource(accessToken: string): CoachDataSource {
  async function get(path: string) {
    const res = await fetch(`${HEVY_API}${path}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Hevy API ${res.status} on ${path}`);
    return res.json();
  }

  let templatesPromise: Promise<ExerciseTemplate[]> | null = null;
  function templates(): Promise<ExerciseTemplate[]> {
    // Memoised per source: agent/plan paths ask repeatedly; the catalogue
    // is ~12 pages and Hevy rate-limits, so fetch it once.
    if (!templatesPromise) templatesPromise = fetchTemplates();
    return templatesPromise;
  }

  async function fetchTemplates(): Promise<ExerciseTemplate[]> {
    const out: ExerciseTemplate[] = [];
    for (let page = 1; page <= 10; page++) {
      const data = await get(`/v1/exercise_templates?page=${page}&pageSize=100`);
      const list = data.exercise_templates ?? [];
      for (const t of list) {
        out.push({
          id: t.id,
          title: t.title,
          muscleGroup: t.primary_muscle_group ?? "other",
          equipment: t.equipment ?? equipmentFromTitle(t.title ?? ""),
        });
      }
      if (page >= (data.page_count ?? 1)) break;
    }
    return out;
  }

  return {
    async getProfile() {
      const me = await get("/v1/user/info");
      return { username: me?.data?.name ?? "hevy-user", unit: "kg" as const };
    },

    async getWorkouts(weeks: number): Promise<WorkoutSession[]> {
      const since = Date.now() - weeks * 7 * 86_400_000;
      const out: WorkoutSession[] = [];
      for (let page = 1; page <= 20; page++) {
        const data = await get(`/v1/workouts?page=${page}&pageSize=10`);
        const list = data.workouts ?? [];
        if (!list.length) break;
        for (const w of list) {
          const date = (w.start_time ?? w.created_at ?? "").slice(0, 10);
          if (Date.parse(date) < since) continue;
          out.push({
            id: w.id,
            date,
            title: w.title ?? "Workout",
            exercises: (w.exercises ?? []).map((e: any) => ({
              exerciseId: e.exercise_template_id,
              title: e.title,
              muscleGroup: "other",
              sets: mapSets(e.sets),
            })),
          });
        }
        const oldest = list[list.length - 1];
        if (Date.parse((oldest.start_time ?? "").slice(0, 10)) < since) break;
        if (page >= (data.page_count ?? 1)) break;
      }
      // Fill muscle groups from templates.
      const tmpl = new Map((await templates()).map((t) => [t.id, t.muscleGroup]));
      for (const w of out)
        for (const e of w.exercises) e.muscleGroup = tmpl.get(e.exerciseId) ?? "other";
      return out;
    },

    async getRoutines(): Promise<Routine[]> {
      const tmpl = new Map((await templates()).map((t) => [t.id, t]));
      const out: Routine[] = [];
      for (let page = 1; page <= 10; page++) {
        const data = await get(`/v1/routines?page=${page}&pageSize=10`);
        const list = data.routines ?? [];
        for (const r of list) {
          out.push({
            id: r.id,
            title: r.title,
            exercises: (r.exercises ?? []).map((e: any) => {
              const sets = mapSets(e.sets);
              const maxReps = Math.max(...sets.map((s) => s.reps), 8);
              const rr = (e.sets ?? []).find((x: HevySet) => x.rep_range)?.rep_range;
              return {
                exerciseId: e.exercise_template_id,
                title: e.title,
                muscleGroup: tmpl.get(e.exercise_template_id)?.muscleGroup ?? "other",
                supersetId: e.superset_id ?? e.supersets_id ?? null,
                notes: e.notes ?? "",
                restSeconds: e.rest_seconds ?? null,
                sets,
                repRange: (rr ? [rr.start, rr.end] : [Math.max(1, maxReps - 2), maxReps]) as [number, number],
              };
            }),
          });
        }
        if (page >= (data.page_count ?? 1)) break;
      }
      return out;
    },

    getTemplates: templates,

    async applyRoutine(routine: Routine) {
      const res = await fetch(`${HEVY_API}/v1/routines/${routine.id}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(toHevyPayload(routine)),
      });
      if (!res.ok) throw new Error(`Hevy API ${res.status} updating routine`);
      return { ok: true, simulated: false };
    },

    async createRoutine(routine: Routine) {
      const res = await fetch(`${HEVY_API}/v1/routines`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(toHevyPayload(routine)),
      });
      if (!res.ok) throw new Error(`Hevy API ${res.status} creating routine`);
      const data = await res.json().catch(() => ({}));
      return { ok: true, simulated: false, id: data?.routine?.id ?? data?.id };
    },
  };
}
