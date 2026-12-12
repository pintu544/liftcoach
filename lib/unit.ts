import { cookies } from "next/headers";
import { toDisplay } from "./coach/rules";

export type Unit = "kg" | "lb";

/** User unit setting (spec req 4: kg/lb per user setting), cookie-backed. */
export async function currentUnit(): Promise<Unit> {
  const jar = await cookies();
  return jar.get("liftcoach_unit")?.value === "lb" ? "lb" : "kg";
}

export function fmtLoad(kg: number, unit: Unit): string {
  return `${toDisplay(kg, unit)} ${unit}`;
}
