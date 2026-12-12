"use client";

import { useState } from "react";
import { diffClass } from "@/components/PlanBits";

// Operate surface: agent reasoning (tool steps), exact diff, and the
// confirm control legible at a glance. Nothing applies without the
// explicit confirm click; undo is one action after apply.

interface Step { tool: string; detail: string }
interface Change {
  routineId: string; routineTitle: string; fromTitle: string; toTitle: string;
  fromLoadKg: number; toLoadKg: number; reps: number; sets: number; reason: string;
}
interface Proposal {
  summary: string; note: string; changes: Change[];
  routines: unknown[]; baseFingerprints: Record<string, string>;
}

export default function AdjustBox({
  adjustEndpoint = "/api/demo/adjust",
  applyEndpoint = "/api/demo/apply",
  undoEndpoint,
  simulated = true,
}: {
  adjustEndpoint?: string;
  applyEndpoint?: string;
  undoEndpoint?: string;
  simulated?: boolean;
}) {
  const [request, setRequest] = useState("");
  const [steps, setSteps] = useState<Step[]>([]);
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [applied, setApplied] = useState<{ routineId: string; title: string }[] | null>(null);
  const [undone, setUndone] = useState(false);

  const QUICK = ["I only have 30 minutes", "No barbell today", "My shoulder hurts, swap overhead press", "Deload this week"];
  async function adjust(preset?: string) {
    const req = preset ?? request;
    if (preset) setRequest(preset);
    setBusy(true); setProposal(null); setSteps([]); setMessage(null); setApplied(null); setUndone(false);
    try {
      const res = await fetch(adjustEndpoint, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request: req }),
      });
      const data = await res.json();
      setSteps(data.steps ?? []);
      setProposal(data.proposal ?? null);
      setMessage(data.message ?? data.error ?? null);
    } catch {
      setMessage("Could not reach the coach. Check your connection and try again.");
    } finally { setBusy(false); }
  }

  async function apply() {
    if (!proposal) return;
    setBusy(true); setMessage(null);
    try {
      const res = await fetch(applyEndpoint, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ routines: proposal.routines, baseFingerprints: proposal.baseFingerprints }),
      });
      const data = await res.json();
      if (!res.ok) { setMessage(data.error ?? "Apply failed. Nothing was written."); return; }
      setApplied(data.applied.map((a: { routineId: string; title: string }) => ({ routineId: a.routineId, title: a.title })));
    } catch {
      setMessage("Apply failed. Nothing was written.");
    } finally { setBusy(false); }
  }

  async function undo() {
    if (!applied?.length) return;
    setBusy(true);
    try {
      if (undoEndpoint) {
        for (const a of applied) {
          const res = await fetch(undoEndpoint, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ routineId: a.routineId }),
          });
          const data = await res.json();
          if (!res.ok) { setMessage(data.warning ?? data.error ?? "Undo failed."); return; }
        }
      }
      setUndone(true); setApplied(null);
    } finally { setBusy(false); }
  }

  return (
    <section aria-label="Ask the coach to adjust">
      <h2>Ask the coach to adjust</h2>
      <p className="sub" id="adjust-hint" style={{ marginTop: 0 }}>
        Swaps, time limits, equipment limits, deloads — the agent shows its
        steps, rules set every load, and nothing applies until you confirm.
      </p>
      <div className="row">
        <label className="sr-only" htmlFor="adjust-request">Adjustment request</label>
        <input
          id="adjust-request" name="adjust-request" autoComplete="off" spellCheck={false}
          type="text" value={request} aria-describedby="adjust-hint"
          onChange={(e) => setRequest(e.target.value)}
          placeholder='Try: "my shoulder hurts, swap overhead press"'
          onKeyDown={(e) => e.key === "Enter" && request.trim() && adjust()}
        />
        <button type="button" onClick={() => adjust()} disabled={busy || !request.trim()}>
          {busy ? "Thinking…" : "Adjust"}
        </button>
      </div>

      <div className="chip-row" aria-label="Quick adjustment requests">
        {QUICK.map((q) => (
          <button key={q} type="button" className="chip" disabled={busy} onClick={() => adjust(q)}>{q}</button>
        ))}
      </div>
      {steps.length > 0 && (
        <ol className="steps" aria-label="Agent steps" aria-live="polite">
          {steps.map((s, i) => (
            <li key={i}><span className="step-check" aria-hidden="true">✓</span><span className="tool">{s.tool}</span><span>{s.detail}</span></li>
          ))}
        </ol>
      )}
      {message && <div className="notice" role="status">{message}</div>}

      {proposal && !applied && (
        <div className="card proposal" style={{ marginTop: 16 }}>
          <h3>Proposal — {proposal.changes.length} change{proposal.changes.length === 1 ? "" : "s"}, review before anything changes</h3>
          <p className="why">{proposal.note}</p>
          <div className="table-wrap"><table className="changes"><caption className="sr-only">Proposed changes with loads and reasons</caption>
            <thead><tr><th scope="col">Routine</th><th scope="col">Change</th><th scope="col">Load</th><th scope="col">Why</th></tr></thead>
            <tbody>
              {proposal.changes.map((c, i) => (
                <tr key={i}>
                  <td>{c.routineTitle}</td>
                  <td>{c.fromTitle === c.toTitle ? c.toTitle : `${c.fromTitle} → ${c.toTitle}`}</td>
                  <td className={diffClass(c.fromLoadKg, c.toLoadKg)}>
                    <span className="from">{c.fromLoadKg} kg</span>{" → "}
                    <span className="to">{c.toLoadKg} kg × {c.reps}</span>
                    <br /><span className="evidence">{c.sets} sets</span>
                  </td>
                  <td className="evidence">{c.reason}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
          <div className="row apply-bar">
            <span className="apply-count">{proposal.changes.length} change{proposal.changes.length === 1 ? "" : "s"} · nothing written yet</span>
            <button type="button" onClick={apply} disabled={busy}>
              {simulated ? "Confirm & apply (simulated in demo)" : "Confirm & write to Hevy"}
            </button>
            <button className="secondary" onClick={() => setProposal(null)} disabled={busy}>
              Discard proposal
            </button>
          </div>
        </div>
      )}

      {applied && (
        <div className="notice success" role="status">
          Applied{simulated ? " (simulated — demo data only)" : " to Hevy"}:{" "}
          {applied.map((a) => a.title).join(", ")}. Previous version snapshotted.
          <div className="row" style={{ marginBottom: 0 }}>
            <button className="secondary" onClick={undo} disabled={busy}>Undo</button>
          </div>
        </div>
      )}
      {undone && <div className="notice success" role="status">Undone — previous routine restored.</div>}
    </section>
  );
}
