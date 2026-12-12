import { describe, expect, it } from "vitest";
import { diffClass, platesPerSide } from "./PlanBits";

describe("plan presentation helpers", () => {
  it("diff direction: up/down/hold never borrow each other's styling", () => {
    expect(diffClass(60, 62.5)).toBe("diff up");
    expect(diffClass(60, 55)).toBe("diff down");
    expect(diffClass(122.5, 122.5)).toBe("diff hold");
  });
  it("plates per side on a 20 kg bar", () => {
    expect(platesPerSide(60)).toEqual([20]);
    expect(platesPerSide(97.5)).toEqual([25, 10, 2.5, 1.25]);
    expect(platesPerSide(20)).toEqual([]);
    expect(platesPerSide(15)).toEqual([]);
  });
});
