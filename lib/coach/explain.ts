import { chat } from "../llm";
import type { PlanChange } from "./rules";

// Reasoning text: numbers are injected from code, the LLM writes only
// the coaching language around them. If the LLM is unavailable or
// invents a number not in the injected set, canned text is used.

export function cannedExplanation(c: PlanChange): string {
  return `${c.evidence} ${c.rule} Next: ${c.targetLoadKg} kg × ${c.targetReps} reps.`;
}

function numbersIn(text: string): number[] {
  return (text.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
}

const explainCache = new Map<string, { at: number; lines: string[] }>();

export async function explainChanges(changes: PlanChange[]): Promise<string[]> {
  const cacheKey = changes.map((c) => `${c.exerciseId}:${c.currentLoadKg}->${c.targetLoadKg}x${c.targetReps}:${c.state}`).join("|");
  const hit = explainCache.get(cacheKey);
  if (hit && Date.now() - hit.at < 3_600_000) return hit.lines;
  const lines = await explainChangesUncached(changes);
  explainCache.set(cacheKey, { at: Date.now(), lines });
  return lines;
}

async function explainChangesUncached(changes: PlanChange[]): Promise<string[]> {
  const facts = changes.map((c, i) =>
    `${i + 1}. ${c.title}: ${c.evidence} Rule: ${c.rule} Target: ${c.targetLoadKg} kg x ${c.targetReps} reps (was ${c.currentLoadKg} kg).`,
  );
  const reply = await chat([
    {
      role: "system",
      content:
        "You are a strength coach explaining next week's plan changes. " +
        "Write one short, encouraging sentence per numbered change. " +
        "Use ONLY the numbers given; never invent weights, reps or dates. " +
        "Reply with exactly one line per change, prefixed with its number.",
    },
    { role: "user", content: facts.join("\n") },
  ]);
  if (!reply) return changes.map(cannedExplanation);

  const lines = reply.split("\n").map((l) => l.trim()).filter(Boolean);
  return changes.map((c, i) => {
    const line = lines.find((l) => l.startsWith(`${i + 1}.`) || l.startsWith(`${i + 1})`));
    if (!line) return cannedExplanation(c);
    const allowed = new Set(numbersIn(facts[i]));
    const invented = numbersIn(line).filter((n) => n !== i + 1 && !allowed.has(n));
    return invented.length ? cannedExplanation(c) : line.replace(/^\d+[.)]\s*/, "");
  });
}
