import { NextResponse } from "next/server";
import { demoSource } from "@/lib/demo";

// Simulated write-back for the demo. Real in-place update + snapshot +
// undo land in Task 7. Nothing applies without explicit confirmation
// in the UI before this is called.
export async function POST() {
  const routines = await demoSource.getRoutines();
  const results = [];
  for (const routine of routines) {
    results.push({ routine: routine.title, ...(await demoSource.applyRoutine(routine)) });
  }
  return NextResponse.json({ applied: results, simulated: true });
}
