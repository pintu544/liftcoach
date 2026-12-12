"use client";

import { useEffect, useRef, useState } from "react";
import { diffClass } from "@/components/PlanBits";
import { Icon, type IconName } from "@/components/Icons";

// Operate surface: agent reasoning (tool steps), exact diff, confirm
// control. Nothing applies without the explicit confirm click; undo is
// one action after apply. Every failure is plain, says whether anything
// was written, and offers recovery (retry / re-run / force undo).

interface Step { tool: string; detail: string }
interface Change {
  routineId: string; routineTitle: string; fromTitle: string; toTitle: string;
  fromLoadKg: number; toLoadKg: number; reps: number; sets: number; reason: string;
}
interface Proposal {
  summary: string; note: string; noteSource?: "ai" | "rules"; changes: Change[];
  routines: unknown[]; baseFingerprints: Record<string, string>;
}
interface FreshLine { exercise: string; before: string; after: string }
type Phase = "idle" | "adjusting" | "applying" | "undoing";
const QUICK: { label: string; icon: IconName }[] = [
  { label: "I only have 30 minutes", icon: "clock" },
  { label: "No barbell today", icon: "equipment" },
  { label: "My shoulder hurts, swap overhead press", icon: "swap" },
  { label: "Deload this week", icon: "trend-down" },
];
// Step-log tool icons: the trace reads at a glance, text stays primary.
const TOOL_ICON: Record<string, IconName> = {
  get_history: "history", search_templates: "search", check_rules: "shield",
  derive_load: "scale", estimate_duration: "clock", identify_exercise: "dumbbell",
  explain_note: "spark",
};

export default function AdjustBox({
  adjustEndpoint = "/api/demo/adjust",
  applyEndpoint = "/api/demo/apply",
  undoEndpoint,
  simulated = true,
}: {
  adjustEndpoint?: string; applyEndpoint?: string;
  undoEndpoint?: string; simulated?: boolean;
}) {
  const [request, setRequest] = useState("");
  const [steps, setSteps] = useState<Step[]>([]);
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [freshDiff, setFreshDiff] = useState<FreshLine[] | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [applied, setApplied] = useState<{ routineId: string; title: string }[] | null>(null);
  const [undone, setUndone] = useState(false);
  const [undoConflict, setUndoConflict] = useState<string | null>(null);
  const [lastRequest, setLastRequest] = useState("");
  const proposalRef = useRef<HTMLHeadingElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const busy = phase !== "idle";

  useEffect(() => { if (proposal) proposalRef.current?.focus(); }, [proposal]);
  useEffect(() => { if (applied || undone) successRef.current?.focus(); }, [applied, undone]);

  async function adjust(preset?: string) {
    const req = (preset ?? request).trim();
    if (!req) return;
    if (preset) setRequest(preset);
    setLastRequest(req);
    setPhase("adjusting"); setProposal(null); setSteps([]); setMessage(null);
    setFreshDiff(null); setApplied(null); setUndone(false); setUndoConflict(null);
    try {
      const res = await fetch(adjustEndpoint, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request: req }),
      });
      const data = await res.json().catch(() => ({}));
      setSteps(data.steps ?? []);
      setProposal(data.proposal ?? null);
      setMessage(!res.ok || (!data.proposal && !data.message)
        ? data.error ?? "The coach could not build a proposal. Nothing was changed — try again."
        : data.message ?? null);
    } catch {
      setMessage("Could not reach the coach. Nothing was changed — check your connection and retry.");
    } finally { setPhase("idle"); }
  }

  async function apply() {
    if (!proposal) return;
    setPhase("applying"); setMessage(null); setFreshDiff(null);
    try {
      const res = await fetch(applyEndpoint, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ routines: proposal.routines, baseFingerprints: proposal.baseFingerprints }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(data.error ?? "Apply failed. Nothing was written.");
        setFreshDiff(Array.isArray(data.freshDiff) ? data.freshDiff : null);
        return;
      }
      setApplied(data.applied.map((a: { routineId: string; title: string }) => ({ routineId: a.routineId, title: a.title })));
      setProposal(null);
    } catch {
      setMessage("Apply failed before anything was written. Check your connection and confirm again.");
    } finally { setPhase("idle"); }
  }

  async function undo(force = false) {
    if (!applied?.length) return;
    setPhase("undoing"); setMessage(null);
    try {
      if (undoEndpoint) {
        for (const a of applied) {
          const res = await fetch(undoEndpoint, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ routineId: a.routineId, force }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            if (data.needsForce) { setUndoConflict(data.warning); return; }
            setMessage(data.warning ?? data.error ?? "Undo failed — your routine is unchanged.");
            return;
          }
        }
      }
      setUndoConflict(null); setUndone(true); setApplied(null);
    } catch {
      setMessage("Undo failed — your routine is unchanged. Check your connection and retry.");
    } finally { setPhase("idle"); }
  }

  const changeCount = proposal?.changes.length ?? 0;
  return (
    <section aria-label="Ask the coach to adjust" aria-busy={busy}>
      <h2 className="icon-heading"><Icon name="spark" size={22} /> Ask the coach to adjust</h2>
      <p className="sub" id="adjust-hint" style={{ marginTop: 0 }}>
        Swaps, time limits, equipment limits, deloads — the agent shows its
        steps, rules set every load, and nothing applies until you confirm.
      </p>
      <div className="row adjust-row">
        <label className="sr-only" htmlFor="adjust-request">Adjustment request</label>
        <input id="adjust-request" name="adjust-request" autoComplete="off" spellCheck={false}
          type="text" value={request} aria-describedby="adjust-hint"
          onChange={(e) => setRequest(e.target.value)}
          placeholder='Try: "my shoulder hurts, swap overhead press"'
          onKeyDown={(e) => e.key === "Enter" && request.trim() && !busy && adjust()} />
        <button type="button" onClick={() => adjust()} disabled={busy || !request.trim()}>
          <Icon name="spark" size={17} /> {phase === "adjusting" ? "Thinking…" : "Adjust"}
        </button>
      </div>
      <div className="chip-row" aria-label="Quick adjustment requests">
        {QUICK.map((q) => (
          <button key={q.label} type="button" className="chip" disabled={busy} onClick={() => adjust(q.label)}>
            <Icon name={q.icon} size={16} /> {q.label}
          </button>
        ))}
      </div>
      {phase === "adjusting" && (
        <div className="steps skeleton-steps" role="status" aria-label="Coach is working">
          <p className="skeleton-line"><span className="spinner" aria-hidden="true" /> Reading your history, checking the rules…</p>
          <div className="skeleton-bar" aria-hidden="true" />
          <div className="skeleton-bar short" aria-hidden="true" />
        </div>
      )}
      {steps.length > 0 && (
        <ol className="steps" aria-label="Agent steps" aria-live="polite">
          {steps.map((s, i) => (
            <li key={i}><span className="step-check"><Icon name="check" size={15} /></span><span className="tool"><Icon name={TOOL_ICON[s.tool] ?? "spark"} size={13} /> {s.tool}</span><span>{s.detail}</span></li>
          ))}
        </ol>
      )}
      {message && (
        <div className="notice" role="alert">
          <p><Icon name="alert" size={16} /> {message}</p>
          {freshDiff && freshDiff.length > 0 && (
            <ul className="fresh-diff">
              {freshDiff.map((l, i) => (
                <li key={i}><strong>{l.exercise}:</strong> in Hevy now {l.before} · proposal wanted {l.after}</li>
              ))}
            </ul>
          )}
          {lastRequest && (
            <div className="row notice-actions">
              <button type="button" className="secondary" disabled={busy} onClick={() => adjust(lastRequest)}>
                {freshDiff ? "Re-run against current Hevy routines" : `Retry: “${lastRequest}”`}
              </button>
            </div>
          )}
        </div>
      )}
      {proposal && !applied && (
        <div className="card proposal" style={{ marginTop: 16 }}>
          <h3 ref={proposalRef} tabIndex={-1}>
            Proposal — {changeCount} change{changeCount === 1 ? "" : "s"}, review before anything changes
          </h3>
          <p className="why">{proposal.note}</p>
          <p className="evidence">
            {proposal.noteSource === "rules"
              ? "Explanation: deterministic rules summary (AI note unavailable or rejected — loads are rule-set either way)."
              : "Explanation: AI-written from rule-set numbers, checked for invented figures."}
          </p>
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
            <span className="apply-count">{changeCount} change{changeCount === 1 ? "" : "s"} · nothing written yet</span>
            <button type="button" onClick={apply} disabled={busy}>
              <Icon name="check" size={17} /> {phase === "applying" ? "Writing…" : simulated ? "Confirm & apply (simulated in demo)" : "Confirm & write to Hevy"}
            </button>
            <button type="button" className="secondary" disabled={busy}
              onClick={() => { setProposal(null); setMessage(null); }}>
              <Icon name="x" size={16} /> Discard proposal
            </button>
          </div>
        </div>
      )}
      {applied && (
        <div className="notice success" role="status" ref={successRef} tabIndex={-1}>
          <p><Icon name="check" size={17} /> <strong>Done.</strong> Applied{simulated ? " (simulated — demo data only, nothing written to Hevy)" : " to Hevy"}:{" "}
            {applied.map((a) => a.title).join(", ")}. Previous version snapshotted, so undo is one tap.</p>
          {undoConflict && (
            <div className="notice" role="alert">
              <p>{undoConflict}</p>
              <div className="row notice-actions">
                <button type="button" className="secondary" disabled={busy} onClick={() => undo(true)}>
                  Undo anyway, overwrite those changes
                </button>
                <button type="button" className="secondary" disabled={busy} onClick={() => setUndoConflict(null)}>
                  Keep current routine
                </button>
              </div>
            </div>
          )}
          <div className="row" style={{ marginBottom: 0 }}>
            <button type="button" className="secondary" onClick={() => undo()} disabled={busy}>
              <Icon name="undo" size={16} /> {phase === "undoing" ? "Undoing…" : "Undo this write"}
            </button>
          </div>
        </div>
      )}
      {undone && (
        <div className="notice success" role="status" ref={successRef} tabIndex={-1}>
          Undone — previous routine restored{simulated ? " (simulated)" : " in Hevy"}.
        </div>
      )}
    </section>
  );
}
