// Adjustment agent (Task 6). A tool-using agent: it reads the request,
// calls get_history / search_templates / check_rules tools in sequence,
// and shows every step. Loads are always derived by deterministic rules;
// the LLM only writes the explanatory note with code-injected numbers.
// Nothing applies without explicit user confirmation (Task 7 flow).

import type { CoachDataSource, ExerciseTemplate, Routine, RoutineExercise } from "../types";
import { checkRules, deriveSwapLoad, plateRound, type ExerciseDecision } from "./rules";
import { chat } from "../llm";

export interface AgentStep {
  tool: string;
  detail: string;
}

export interface ProposalChange {
  routineId: string;
  routineTitle: string;
  exerciseId: string;
  fromTitle: string;
  toExerciseId: string;
  toTitle: string;
  fromLoadKg: number;
  toLoadKg: number;
  reps: number;
  sets: number;
  reason: string;
}

export interface AgentResult {
  intent: "swap" | "time" | "equipment" | "deload" | "unknown";
  steps: AgentStep[];
  proposal: {
    summary: string;
    note: string;
    /** "ai" = LLM sentence passed the invented-number guard;
        "rules" = deterministic fallback shown when AI is down/rejected. */
    noteSource: "ai" | "rules";
    changes: ProposalChange[];
    /** Full updated routines, ready for the confirm/apply flow. */
    routines: Routine[];
    /** Fingerprints of routines as seen at proposal time (stale guard). */
    baseFingerprints: Record<string, string>;
  } | null;
  message?: string;
}

export function routineFingerprint(r: Routine): string {
  return JSON.stringify(
    r.exercises.map((e) => [
      e.exerciseId,
      e.supersetId,
      e.notes,
      e.restSeconds,
      e.sets.map((s) => [s.weightKg, s.reps, s.type ?? "normal", s.rpe ?? null]),
    ]),
  );
}

const EQUIPMENT_WORDS: Record<string, string> = {
  barbell: "barbell",
  dumbbell: "dumbbell",
  machine: "machine",
  cable: "cable",
  kettlebell: "kettlebell",
};

export async function runAdjustmentAgent(
  source: CoachDataSource,
  request: string,
): Promise<AgentResult> {
  const steps: AgentStep[] = [{ tool: "read_request", detail: `"${request}"` }];
  const lower = request.toLowerCase();
  const [routines, templates, workouts] = await Promise.all([
    source.getRoutines(),
    source.getTemplates(),
    source.getWorkouts(8),
  ]);

  // --- tools -------------------------------------------------------------
  const tools = {
    get_history(exerciseId: string) {
      const points: string[] = [];
      for (const w of workouts) {
        const ex = w.exercises.find((e) => e.exerciseId === exerciseId);
        if (!ex) continue;
        const top = Math.max(...ex.sets.map((s) => s.weightKg), 0);
        points.push(`${w.date}: ${top} kg`);
      }
      steps.push({
        tool: "get_history",
        detail: points.length
          ? `${exerciseId} — ${points.slice(-4).join(", ")}`
          : `${exerciseId} — no logged sessions`,
      });
      return points;
    },
    search_templates(muscle: string, equipment?: string): ExerciseTemplate[] {
      const found = templates.filter(
        (t) => t.muscleGroup === muscle && (!equipment || t.equipment === equipment),
      );
      steps.push({
        tool: "search_templates",
        detail: `muscle=${muscle}${equipment ? ` equipment=${equipment}` : ""} → ${found.map((t) => t.title).join(", ") || "none"}`,
      });
      return found;
    },
    check_rules(plan: ExerciseDecision[]): string[] {
      const violations = checkRules(plan);
      steps.push({
        tool: "check_rules",
        detail: violations.length ? `REJECTED: ${violations.join("; ")}` : "proposal passes all rule limits",
      });
      return violations;
    },
  };

  if (!routines.length) {
    return { intent: "unknown", steps, proposal: null, message: "No routines to adjust yet." };
  }

  const allExercises = routines.flatMap((r) =>
    r.exercises.map((e) => ({ routine: r, exercise: e })),
  );
  const clone = (rs: Routine[]): Routine[] => JSON.parse(JSON.stringify(rs));
  const decisions: ExerciseDecision[] = [];
  const changes: ProposalChange[] = [];
  let updated = clone(routines);
  let intent: AgentResult["intent"] = "unknown";
  let summary = "";

  const bannedEquipment = Object.keys(EQUIPMENT_WORDS).find((w) =>
    new RegExp(`no ${w}|without (a )?${w}|${w} (is )?(taken|busy|unavailable)`).test(lower),
  );
  const minutesMatch = lower.match(/(\d{1,3})\s*(min|minutes)/)
    ?? (/(an|one) hour/.test(lower) ? [null, "60"] : null)
    ?? lower.match(/(\d+(?:\.\d+)?)\s*hours?/);
  const isDeload = /deload|lighter|easy week|recovery week/.test(lower);
  const isSwap = /swap|replace|hurt|pain|instead|alternative/.test(lower);

  const swapExercise = (
    routine: Routine,
    exercise: RoutineExercise,
    opts: { avoidEquipment?: string; reason: string },
  ): boolean => {
    tools.get_history(exercise.exerciseId);
    const candidates = tools
      .search_templates(exercise.muscleGroup)
      .filter(
        (t) =>
          t.id !== exercise.exerciseId &&
          (!opts.avoidEquipment || t.equipment !== opts.avoidEquipment),
      );
    if (!candidates.length) return false;
    // Prefer a different equipment type (pain/equipment swaps), then a
    // recognisable staple over an obscure variant.
    const pick = [...candidates].sort((a, b) => {
      const fromWords = new Set(exercise.title.toLowerCase().split(/[^a-z]+/));
      const score = (t: ExerciseTemplate) =>
        (opts.avoidEquipment && t.equipment !== opts.avoidEquipment ? 2 : 0) +
        (t.equipment !== "other" ? 1 : 0) +
        // Same movement pattern first (press -> press, row -> row).
        t.title.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3 && fromWords.has(w)).length * 3 -
        t.title.length / 100;
      return score(b) - score(a);
    })[0];
    const derived = deriveSwapLoad(exercise.muscleGroup, workouts);
    steps.push({
      tool: "derive_load",
      detail: `${pick.title} starting load ${derived.loadKg} kg (0.7× best related lift: ${derived.basedOn})`,
    });
    const target = updated
      .find((r) => r.id === routine.id)!
      .exercises.find((e) => e.exerciseId === exercise.exerciseId)!;
    const fromLoad = Math.max(...exercise.sets.map((s) => s.weightKg), 0);
    target.exerciseId = pick.id;
    target.title = pick.title;
    target.sets = exercise.sets.map((s) => ({ ...s, weightKg: derived.loadKg, reps: exercise.repRange[0] }));
    changes.push({
      routineId: routine.id,
      routineTitle: routine.title,
      exerciseId: exercise.exerciseId,
      fromTitle: exercise.title,
      toExerciseId: pick.id,
      toTitle: pick.title,
      fromLoadKg: fromLoad,
      toLoadKg: derived.loadKg,
      reps: exercise.repRange[0],
      sets: exercise.sets.length,
      reason: opts.reason,
    });
    decisions.push({
      exerciseId: pick.id,
      title: pick.title,
      state: "build-reps",
      currentLoadKg: derived.loadKg,
      targetLoadKg: derived.loadKg,
      targetReps: exercise.repRange[0],
      repRange: exercise.repRange,
      evidence: derived.basedOn,
      rule: "swap load derivation",
    });
    return true;
  };

  if (isDeload) {
    intent = "deload";
    for (const routine of updated) {
      for (const exercise of routine.exercises) {
        tools.get_history(exercise.exerciseId);
        const fromLoad = Math.max(...exercise.sets.map((s) => s.weightKg), 0);
        const toLoad = plateRound(fromLoad * 0.9);
        exercise.sets = exercise.sets.map((s) => ({ ...s, weightKg: toLoad, reps: exercise.repRange[0] }));
        changes.push({
          routineId: routine.id, routineTitle: routine.title,
          exerciseId: exercise.exerciseId, fromTitle: exercise.title,
          toExerciseId: exercise.exerciseId, toTitle: exercise.title,
          fromLoadKg: fromLoad, toLoadKg: toLoad,
          reps: exercise.repRange[0], sets: exercise.sets.length,
          reason: "Deload week: −10% load, bottom of rep range.",
        });
        decisions.push({
          exerciseId: exercise.exerciseId, title: exercise.title, state: "plateau-deload",
          currentLoadKg: fromLoad, targetLoadKg: toLoad, targetReps: exercise.repRange[0],
          repRange: exercise.repRange, evidence: "user requested deload", rule: "deload −10%",
        });
      }
    }
    summary = `Deload week across ${updated.length} routine(s): every load −10%, reps at the bottom of the range.`;
  } else if (minutesMatch) {
    intent = "time";
    const minutes = /hours?/.test(minutesMatch[0] ?? "") && minutesMatch[1] !== "60"
      ? Math.round(Number(minutesMatch[1]) * 60)
      : Number(minutesMatch[1]);
    // Estimate: each set ≈ 45 s work + rest. Trim sets from the end of
    // each routine (accessories first) until the estimate fits.
    for (const routine of updated) {
      const estimate = () =>
        routine.exercises.reduce(
          (sec, e) => sec + e.sets.length * (45 + (e.restSeconds ?? 90)),
          0,
        ) / 60;
      steps.push({
        tool: "estimate_duration",
        detail: `${routine.title} ≈ ${Math.round(estimate())} min, target ${minutes} min`,
      });
      let guard = 0;
      while (estimate() > minutes && guard++ < 50) {
        const last = [...routine.exercises].reverse().find((e) => e.sets.length > 1);
        if (!last) break;
        last.sets = last.sets.slice(0, -1);
      }
      for (const exercise of routine.exercises) {
        const original = routines.find((r) => r.id === routine.id)!
          .exercises.find((e) => e.exerciseId === exercise.exerciseId)!;
        if (exercise.sets.length !== original.sets.length) {
          const load = Math.max(...exercise.sets.map((s) => s.weightKg), 0);
          changes.push({
            routineId: routine.id, routineTitle: routine.title,
            exerciseId: exercise.exerciseId, fromTitle: exercise.title,
            toExerciseId: exercise.exerciseId, toTitle: exercise.title,
            fromLoadKg: load, toLoadKg: load,
            reps: exercise.repRange[0], sets: exercise.sets.length,
            reason: `Trimmed ${original.sets.length} → ${exercise.sets.length} sets to fit ${minutes} minutes.`,
          });
          decisions.push({
            exerciseId: exercise.exerciseId, title: exercise.title, state: "build-reps",
            currentLoadKg: load, targetLoadKg: load, targetReps: exercise.repRange[0],
            repRange: exercise.repRange, evidence: "time limit", rule: "trim accessory sets",
          });
        }
      }
      steps.push({
        tool: "estimate_duration",
        detail: `${routine.title} now ≈ ${Math.round(estimate())} min`,
      });
    }
    summary = changes.length
      ? `Trimmed accessory sets so each routine fits about ${minutes} minutes. Main lifts untouched.`
      : `Your routines already fit in ${minutes} minutes — nothing to trim.`;
  } else if (bannedEquipment && !isSwap) {
    intent = "equipment";
    for (const { routine, exercise } of allExercises) {
      const tmpl = templates.find((t) => t.id === exercise.exerciseId);
      if (tmpl?.equipment === bannedEquipment) {
        swapExercise(routine, exercise, {
          avoidEquipment: bannedEquipment,
          reason: `No ${bannedEquipment} available — swapped to same-muscle alternative.`,
        });
      }
    }
    summary = changes.length
      ? `Swapped every ${bannedEquipment} exercise for a same-muscle alternative.`
      : `No ${bannedEquipment} exercises in your routines — nothing to change.`;
  } else if (isSwap || bannedEquipment) {
    intent = "swap";
    // Longest title-word match wins (bench vs overhead press lesson).
    const target = [...allExercises]
      .map((x) => ({
        x,
        score: x.exercise.title.toLowerCase().split(" ")
          .filter((w) => w.length > 3 && lower.includes(w)).length,
      }))
      .sort((a, b) => b.score - a.score)
      .find((s) => s.score > 0)?.x;
    if (!target) {
      return {
        intent: "swap", steps, proposal: null,
        message: `Which exercise should I swap? Your routines have: ${[...new Set(allExercises.map((x) => x.exercise.title))].join(", ")}.`,
      };
    }
    steps.push({
      tool: "identify_exercise",
      detail: `${target.exercise.title} (${target.routine.title})`,
    });
    const ok = swapExercise(target.routine, target.exercise, {
      avoidEquipment: bannedEquipment,
      reason: "Requested swap; load derived from related-lift history.",
    });
    if (!ok) {
      return { intent, steps, proposal: null, message: `No suitable swap found for ${target.exercise.title}.` };
    }
    summary = `Swap ${changes[0].fromTitle} → ${changes[0].toTitle} at ${changes[0].toLoadKg} kg × ${changes[0].reps}.`;
  } else {
    return {
      intent,
      steps,
      proposal: null,
      message:
        'I can handle swaps ("shoulder hurts, swap overhead press"), time limits ("only 40 minutes"), equipment limits ("no barbell today") and deloads ("deload this week").',
    };
  }

  // Rule validation gate: invalid proposals are rejected, never shown
  // as applyable.
  const violations = tools.check_rules(decisions);
  if (violations.length) {
    return {
      intent, steps, proposal: null,
      message: `Proposal rejected by rule check: ${violations.join("; ")}`,
    };
  }
  if (!changes.length) {
    return { intent, steps, proposal: null, message: summary };
  }

  const facts = changes
    .map((c) => `${c.fromTitle} -> ${c.toTitle} ${c.toLoadKg} kg x ${c.reps} (${c.reason})`)
    .join("; ");
  const aiNote = await chat([
    {
      role: "system",
      content:
        "You are a strength coach. One short sentence explaining this adjustment. Use only the numbers given; never invent weights or reps.",
    },
    { role: "user", content: `Request: ${request}. Changes: ${facts}` },
  ]);
  const allowed = new Set((facts.match(/\d+(?:\.\d+)?/g) ?? []).map(Number));
  const invented = aiNote
    ? (aiNote.match(/\d+(?:\.\d+)?/g) ?? []).map(Number).filter((n) => !allowed.has(n))
    : [1];

  const noteSource = aiNote && !invented.length ? "ai" : "rules";
  steps.push({
    tool: "explain_note",
    detail: noteSource === "ai"
      ? "AI explanation passed the invented-number check"
      : "AI unavailable or rejected — showing the deterministic rules summary instead",
  });
  return {
    intent,
    steps,
    proposal: {
      summary,
      note: noteSource === "ai" ? (aiNote as string) : summary,
      noteSource,
      changes,
      routines: updated.filter((r) => changes.some((c) => c.routineId === r.id)),
      baseFingerprints: Object.fromEntries(
        routines.map((r) => [r.id, routineFingerprint(r)]),
      ),
    },
  };
}
