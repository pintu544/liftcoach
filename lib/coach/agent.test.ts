import { describe, expect, it, vi } from "vitest";

vi.mock("../llm", () => ({ chat: async () => null }));

import { runAdjustmentAgent, routineFingerprint } from "./agent";
import { demoSource } from "../demo";

describe("adjustment agent", () => {
  it("swap: shoulder hurts, swap overhead press → validated proposal with tool steps", async () => {
    const r = await runAdjustmentAgent(demoSource, "my shoulder hurts, swap overhead press");
    expect(r.intent).toBe("swap");
    expect(r.proposal).not.toBeNull();
    expect(r.proposal!.changes[0].fromTitle).toBe("Overhead Press");
    expect(r.proposal!.changes[0].toTitle).toBe("Dumbbell Shoulder Press");
    // derived: 0.7 * 35 kg best shoulders = 24.5 -> plate 25
    expect(r.proposal!.changes[0].toLoadKg).toBe(25);
    const tools = r.steps.map((s) => s.tool);
    expect(tools).toContain("get_history");
    expect(tools).toContain("search_templates");
    expect(tools).toContain("check_rules");
    expect(r.steps.map((s) => s.detail).join(" ")).toMatch(/passes/);
    // LLM mocked down: fallback must be visible, never silent
    expect(r.proposal!.noteSource).toBe("rules");
    expect(r.steps.at(-1)!.tool).toBe("explain_note");
  });

  it("deload: every load -10% plate-rounded", async () => {
    const r = await runAdjustmentAgent(demoSource, "deload this week");
    expect(r.intent).toBe("deload");
    const squat = r.proposal!.changes.find((c) => c.fromTitle === "Squat")!;
    expect(squat.fromLoadKg).toBe(95);
    expect(squat.toLoadKg).toBe(85); // 95*0.9=85.5 -> 85
  });

  it("equipment: no barbell swaps all barbell exercises", async () => {
    const r = await runAdjustmentAgent(demoSource, "no barbell today");
    expect(r.intent).toBe("equipment");
    expect(r.proposal!.changes.length).toBeGreaterThanOrEqual(4);
    for (const routine of r.proposal!.routines) {
      const templates = await demoSource.getTemplates();
      for (const e of routine.exercises) {
        const t = templates.find((x) => x.id === e.exerciseId);
        if (t) expect(t.equipment).not.toBe("barbell");
      }
    }
  });

  it("time: only 40 minutes trims sets, main lift kept", async () => {
    const r = await runAdjustmentAgent(demoSource, "I only have 15 minutes");
    expect(r.intent).toBe("time");
    expect(r.proposal).not.toBeNull();
    for (const routine of r.proposal!.routines) {
      const mins = routine.exercises.reduce(
        (sec, e) => sec + e.sets.length * (45 + (e.restSeconds ?? 90)), 0) / 60;
      expect(mins).toBeLessThanOrEqual(16);
      expect(routine.exercises[0].sets.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("unknown request explains supported intents, no proposal", async () => {
    const r = await runAdjustmentAgent(demoSource, "make me huge please");
    expect(r.proposal).toBeNull();
    expect(r.message).toMatch(/swap/);
  });

  it("fingerprint changes when routine changes (stale guard basis)", async () => {
    const [push] = await demoSource.getRoutines();
    const changed = JSON.parse(JSON.stringify(push));
    changed.exercises[0].sets[0].weightKg += 2.5;
    expect(routineFingerprint(changed)).not.toBe(routineFingerprint(push));
    expect(routineFingerprint(push)).toBe(routineFingerprint(JSON.parse(JSON.stringify(push))));
  });
});
