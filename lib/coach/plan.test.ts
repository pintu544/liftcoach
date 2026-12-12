import { describe, expect, it } from "vitest";
import { buildPlan, planFrom } from "./plan";
import { demoSource } from "../demo";

describe("plan computation", () => {
  it("planFrom matches buildPlan on the same data (no double fetch needed)", async () => {
    const [workouts, routines] = await Promise.all([
      demoSource.getWorkouts(8), demoSource.getRoutines(),
    ]);
    expect(planFrom(workouts, routines)).toEqual(await buildPlan(demoSource));
  });
  it("empty routines produce an empty plan, not a crash", () => {
    expect(planFrom([], [])).toEqual([]);
  });
});
