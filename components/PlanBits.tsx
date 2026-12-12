// Shared plan presentation bits, from UI research (UI-RESEARCH.md):
// summary-first tiering, signed delta chips (meaning never colour-only),
// plate stack as data for barbell loads.
import type { PlanChange } from "@/lib/coach/rules";
import { Icon } from "./Icons";
import { toDisplay } from "../lib/coach/rules";

export function stateLabel(state: string): string {
  return state.replace(/-/g, " ");
}

/** Direction class for a load diff, so hold/deload never borrow progress styling. */
export function diffClass(from: number, to: number): string {
  return to > from ? "diff up" : to < from ? "diff down" : "diff hold";
}

export function DeltaChip({ from, to, unit = "kg" }: { from: number; to: number; unit?: "kg" | "lb" }) {
  const d = Math.round((toDisplay(to, unit) - toDisplay(from, unit)) * 10) / 10;
  if (d === 0) return <span className="delta hold"><Icon name="pause" size={12} /> hold</span>;
  return (
    <span className={`delta ${d > 0 ? "up" : "down"}`}>
      <Icon name={d > 0 ? "arrow-up" : "arrow-down"} size={12} />
      {d > 0 ? "+" : "−"}{Math.abs(d)} {unit}
    </span>
  );
}

/** Per-side plates for a barbell load (20 kg bar), greedy denominations. */
export function platesPerSide(loadKg: number): number[] {
  let side = (loadKg - 20) / 2;
  if (side <= 0) return [];
  const out: number[] = [];
  for (const p of [25, 20, 15, 10, 5, 2.5, 1.25]) {
    while (side >= p - 1e-9) { out.push(p); side -= p; }
  }
  return Math.abs(side) < 1e-9 ? out : [];
}

export function PlateStack({ title, loadKg }: { title: string; loadKg: number }) {
  if (/dumbbell|cable|machine|bodyweight|band/i.test(title)) return null;
  if (!/barbell|squat|deadlift|bench press|overhead press|military press|\brow\b|hip thrust|good morning/i.test(title)) return null;
  const plates = platesPerSide(loadKg);
  if (!plates.length) return null;
  return (
    <p className="plate-stack" aria-label={`Per side plates: ${plates.join(", ")} kilograms, on a 20 kilogram bar`}>
      <span aria-hidden="true" className="plate-stack-glyphs">
        <span className="mini-bar" />
        {plates.map((p, i) => (
          <span key={i} className={`mini-plate${p >= 20 ? " heavy" : ""}`} style={{ height: `${16 + p * 1.15}px` }}>{p}</span>
        ))}
        <span className="mini-collar" />
      </span>
      <span>per side: {plates.join(" + ")} <span className="unit">(20 kg bar)</span></span>
    </p>
  );
}

export function SummaryStrip({ changes }: { changes: PlanChange[] }) {
  if (!changes.length) return null;
  const up = changes.filter((c) => c.targetLoadKg > c.currentLoadKg).length;
  const down = changes.filter((c) => c.targetLoadKg < c.currentLoadKg).length;
  const hold = changes.length - up - down;
  return (
    <div className="summary-strip" aria-label="Plan summary">
      <div><strong>{changes.length}</strong><span><Icon name="dumbbell" size={14} /> exercises reviewed</span></div>
      <div><strong className="up">{up}</strong><span><Icon name="trend-up" size={14} /> progressing</span></div>
      <div><strong>{hold}</strong><span><Icon name="pause" size={14} /> holding</span></div>
      <div><strong className="down">{down}</strong><span><Icon name="trend-down" size={14} /> deloading</span></div>
    </div>
  );
}
