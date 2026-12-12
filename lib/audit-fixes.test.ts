import { describe, expect, it } from "vitest";
import { needsRefresh } from "./db";
import { equipmentFromTitle } from "./hevy";
import { toHevyPayload } from "./coach/apply";
import { toDisplay } from "./coach/rules";
import type { Routine } from "./types";

describe("token refresh decision", () => {
  it("refreshes when expired or near expiry, not otherwise", () => {
    const now = Date.parse("2026-12-12T10:00:00Z");
    expect(needsRefresh("2026-12-12T09:00:00Z", now)).toBe(true);
    expect(needsRefresh("2026-12-12T10:00:30Z", now)).toBe(true);
    expect(needsRefresh("2026-12-12T11:00:00Z", now)).toBe(false);
    expect(needsRefresh(null, now)).toBe(false);
  });
});

describe("equipment derivation (Hevy templates have no equipment field)", () => {
  it("derives from title", () => {
    expect(equipmentFromTitle("Bench Press (Barbell)")).toBe("barbell");
    expect(equipmentFromTitle("Bicep Curl (Dumbbell)")).toBe("dumbbell");
    expect(equipmentFromTitle("Lat Pulldown (Cable)")).toBe("cable");
    expect(equipmentFromTitle("Pull Up")).toBe("bodyweight");
    expect(equipmentFromTitle("Mystery Move")).toBe("other");
  });
});

describe("bodyweight sets survive write-back", () => {
  it("payload sends weight_kg null, not 0, and keeps the set", () => {
    const routine: Routine = {
      id: "r1", title: "Calisthenics",
      exercises: [{
        exerciseId: "PU", title: "Pull Up", muscleGroup: "back",
        supersetId: null, notes: "", restSeconds: 90, repRange: [5, 8],
        sets: [{ weightKg: 0, reps: 6, type: "normal", rpe: null }],
      }],
    };
    const p = toHevyPayload(routine);
    expect(p.routine.exercises[0].sets).toHaveLength(1);
    expect(p.routine.exercises[0].sets[0].weight_kg).toBeNull();
    expect(p.routine.exercises[0].sets[0].rep_range).toEqual({ start: 5, end: 8 });
  });
});

describe("kg/lb display", () => {
  it("converts to nearest 0.5 lb", () => {
    expect(toDisplay(100, "kg")).toBe(100);
    expect(toDisplay(100, "lb")).toBe(220.5);
    expect(toDisplay(60, "lb")).toBe(132.5);
  });
});
