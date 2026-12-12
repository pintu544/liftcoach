import { demoSource } from "@/lib/demo";
import { buildPlan } from "@/lib/coach/plan";
import { cannedExplanation } from "@/lib/coach/explain";
import AdjustBox from "@/components/AdjustBox";
import ShareButton from "@/components/ShareButton";
import { DeltaChip, PlateStack, diffClass, SummaryStrip, stateLabel } from "@/components/PlanBits";

// Persuade surface, demo as front door: the plan below is live on
// sample data, no sign-in. Reasoning visible, user confirms writes.
export default async function Home() {
  const changes = await buildPlan(demoSource);
  const up = changes.filter((c) => c.targetLoadKg > c.currentLoadKg).length;
  const down = changes.filter((c) => c.targetLoadKg < c.currentLoadKg).length;
  const hold = changes.length - up - down;
  return (
    <main id="main">
      <p className="eyebrow">LiftCoach AI · for Hevy routines</p>
      <h1>Next week&apos;s loads, <span className="thin">decided by rules.</span></h1>
      <p className="sub">
        Reads 8 weeks of your training, detects plateaus, computes next week
        with deterministic rules, explains every change — and writes it back
        into Hevy only when you confirm. This page is a live demo on sample data.
      </p>
      <div className="plates" aria-hidden="true"><span className="plate p25">25</span><span className="plate p20">20</span><span className="plate p15">15</span><span className="plate p10">10</span><span className="bar" /></div>
      <p className="trust-line">Rules decide loads · AI explains · you confirm every write · undo kept</p>
      <div className="cta">
        <span className="cta-item">
          <a className="btn" href="#plan">Try the demo</a>
          <span className="cta-note">No sign-in · live sample plan below</span>
        </span>
        <span className="cta-item">
          <a className="btn secondary" href="/api/auth/hevy">Connect Hevy</a>
          <span className="cta-note">Your real plan in about two minutes</span>
        </span>
      </div>
      <ol className="judge-path" aria-label="How to test LiftCoach">
        <li><strong>1 · See the plan</strong><span>Demo diff below: {changes.length} exercises reviewed — {up} progressing, {hold} holding, {down} deloading, each with evidence.</span></li>
        <li><strong>2 · Ask for an adjustment</strong><span>Try “my shoulder hurts” — watch the agent steps, then review the diff.</span></li>
        <li><strong>3 · Confirm or discard</strong><span>Nothing writes without your click; undo is kept after every write.</span></li>
      </ol>

      <div className="proof" aria-label="How LiftCoach works">
        <div>
          <strong>Rules decide the loads</strong>
          <span>Double progression, plateau hold-then-deload, missed-week repeat. The AI never invents a weight.</span>
        </div>
        <div>
          <strong>Reasoning you can audit</strong>
          <span>Every change shows the data seen, the rule applied, and the exact numbers — next to the diff.</span>
        </div>
        <div>
          <strong>You confirm every write</strong>
          <span>Before/after diff, stale-write guard, snapshot and one-action undo. Nothing changes silently.</span>
        </div>
      </div>

      <h2 id="plan">Next week&apos;s plan — before / after</h2>
      <p className="demo-chip">Demo lifter · sample data, clearly labelled</p>
      <SummaryStrip changes={changes} />
      {changes.map((c) => (
        <div className="card" key={`${c.routineId}-${c.exerciseId}`}>
          <h3>
            <span>
              {c.title} <span className="badge">{c.routineTitle}</span>{" "}
              <span className={`badge state-${c.state}`}>{stateLabel(c.state)}</span>
            </span>
            <span className={diffClass(c.currentLoadKg, c.targetLoadKg)}>
              <span className="from">{c.currentLoadKg} kg</span>{" → "}
              <span className="to">{c.targetLoadKg} <span className="unit">kg</span> × {c.targetReps}</span>{" "}
              <DeltaChip from={c.currentLoadKg} to={c.targetLoadKg} />
            </span>
          </h3>
          <p className="why">{cannedExplanation(c)}</p>
          <PlateStack title={c.title} loadKg={c.targetLoadKg} />
          <p className="evidence">Evidence: {c.evidence}</p>
        </div>
      ))}

      <AdjustBox />

      <h2>Share the week</h2>
      <p className="sub" style={{ marginTop: 0 }}>
        A read-only coach report link with a social preview — send it to your
        training partner or post your progress.
      </p>
      <ShareButton label="Share this demo coach report" />

      <footer>
        LiftCoach AI · Built for Hevy Labs · Demo data is sample data;
        connect Hevy for your real plan.
      </footer>
    </main>
  );
}
