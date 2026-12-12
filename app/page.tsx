import { currentUnit, fmtLoad } from "@/lib/unit";
import { toDisplay } from "@/lib/coach/rules";
import UnitToggle from "@/components/UnitToggle";
import { demoSource } from "@/lib/demo";
import { buildPlan } from "@/lib/coach/plan";
import { cannedExplanation } from "@/lib/coach/explain";
import AdjustBox from "@/components/AdjustBox";
import ShareButton from "@/components/ShareButton";
import { DeltaChip, PlateStack, diffClass, SummaryStrip, stateLabel } from "@/components/PlanBits";
import { Icon, PlateMark } from "@/components/Icons";
import { AppPreview, BarbellIllustration } from "@/components/HeroVisual";

// Persuade surface, demo as front door: the plan below is live on
// sample data, no sign-in. Reasoning visible, user confirms writes.
export default async function Home() {
  const unit = await currentUnit();
  const changes = await buildPlan(demoSource);
  const up = changes.filter((c) => c.targetLoadKg > c.currentLoadKg).length;
  const down = changes.filter((c) => c.targetLoadKg < c.currentLoadKg).length;
  const hold = changes.length - up - down;
  const featured = changes.find((c) => c.targetLoadKg > c.currentLoadKg && /squat|deadlift|bench/i.test(c.title)) ?? changes[0];
  return (
    <main id="main">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow brand-row"><PlateMark size={30} /> LiftCoach AI · for Hevy routines</p>
          <h1>Next week&apos;s loads, <span className="thin">decided by rules.</span></h1>
          <p className="sub">
            Reads 8 weeks of your training, detects plateaus, computes next week
            with deterministic rules, explains every change — and writes it back
            into Hevy only when you confirm. This page is a live demo on sample data.
          </p>
          <p className="trust-line">
            <span><Icon name="shield" size={15} /> Rules decide loads</span>
            <span><Icon name="spark" size={15} /> AI explains</span>
            <span><Icon name="check" size={15} /> You confirm every write</span>
            <span><Icon name="undo" size={15} /> Undo kept</span>
          </p>
          <div className="cta">
            <span className="cta-item">
              <a className="btn" href="#plan"><Icon name="play" size={17} /> Try the demo</a>
              <span className="cta-note">No sign-in · live sample plan below</span>
            </span>
            <span className="cta-item">
              <a className="btn secondary" href="/api/auth/hevy"><Icon name="connect" size={17} /> Connect Hevy</a>
              <span className="cta-note">Your real plan in about two minutes</span>
            </span>
          </div>
        </div>
        <div className="hero-visual">
          <BarbellIllustration loadKg={featured.targetLoadKg} title={featured.title} />
          <AppPreview changes={changes} />
        </div>
      </section>
      <ol className="judge-path" aria-label="How to test LiftCoach">
        <li><span className="step-icon"><Icon name="list" size={20} /></span><strong>1 · See the plan</strong><span>Demo diff below: {changes.length} exercises reviewed — {up} progressing, {hold} holding, {down} deloading, each with evidence.</span></li>
        <li><span className="step-icon"><Icon name="spark" size={20} /></span><strong>2 · Ask for an adjustment</strong><span>Try “my shoulder hurts” — watch the agent steps, then review the diff.</span></li>
        <li><span className="step-icon"><Icon name="check" size={20} /></span><strong>3 · Confirm or discard</strong><span>Nothing writes without your click; undo is kept after every write.</span></li>
      </ol>

      <div className="proof" aria-label="How LiftCoach works">
        <div>
          <span className="step-icon"><Icon name="scale" size={20} /></span>
          <strong>Rules decide the loads</strong>
          <span>Double progression, plateau hold-then-deload, missed-week repeat. The AI never invents a weight.</span>
        </div>
        <div>
          <span className="step-icon"><Icon name="search" size={20} /></span>
          <strong>Reasoning you can audit</strong>
          <span>Every change shows the data seen, the rule applied, and the exact numbers — next to the diff.</span>
        </div>
        <div>
          <span className="step-icon"><Icon name="shield" size={20} /></span>
          <strong>You confirm every write</strong>
          <span>Before/after diff, stale-write guard, snapshot and one-action undo. Nothing changes silently.</span>
        </div>
      </div>

      <h2 id="plan">Next week&apos;s plan — before / after</h2>
      <p className="demo-chip">Demo lifter · sample data, clearly labelled</p>
      <div className="row"><SummaryStrip changes={changes} /><UnitToggle unit={unit} /></div>
      {changes.map((c) => (
        <div className="card" key={`${c.routineId}-${c.exerciseId}`}>
          <h3>
            <span>
              {c.title} <span className="badge">{c.routineTitle}</span>{" "}
              <span className={`badge state-${c.state}`}>{stateLabel(c.state)}</span>
            </span>
            <span className={diffClass(c.currentLoadKg, c.targetLoadKg)}>
              <span className="from">{fmtLoad(c.currentLoadKg, unit)}</span>{" → "}
              <span className="to">{toDisplay(c.targetLoadKg, unit)} <span className="unit">{unit}</span> × {c.targetReps}</span>{" "}
              <DeltaChip from={c.currentLoadKg} to={c.targetLoadKg} unit={unit} />
            </span>
          </h3>
          <p className="why">{cannedExplanation(c)}</p>
          <PlateStack title={c.title} loadKg={c.targetLoadKg} />
          <p className="evidence">Evidence: {c.evidence}</p>
        </div>
      ))}

      <AdjustBox />

      <h2 className="icon-heading"><Icon name="share" size={22} /> Share the week</h2>
      <p className="sub" style={{ marginTop: 0 }}>
        A read-only coach report link with a social preview — send it to your
        training partner or post your progress.
      </p>
      <ShareButton label="Share this demo coach report" />

      <footer>
        <PlateMark size={22} /> LiftCoach AI · Built for Hevy Labs · Demo data is sample data;
        connect Hevy for your real plan.
      </footer>
    </main>
  );
}
