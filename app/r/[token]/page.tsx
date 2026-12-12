import { currentUnit, fmtLoad } from "@/lib/unit";
import { toDisplay } from "@/lib/coach/rules";
import UnitToggle from "@/components/UnitToggle";
import type { Metadata } from "next";
import { getShareReport } from "@/lib/db";
import { cannedExplanation } from "@/lib/coach/explain";
import type { PlanChange } from "@/lib/coach/rules";
import { DeltaChip, PlateStack, SummaryStrip, diffClass, stateLabel } from "@/components/PlanBits";
import { Icon, PlateMark } from "@/components/Icons";
import { BarbellIllustration } from "@/components/HeroVisual";

export async function generateMetadata(
  { params }: { params: Promise<{ token: string }> },
): Promise<Metadata> {
  const { token } = await params;
  const report = await getShareReport(token).catch(() => null);
  const title = report
    ? `${report.username}'s LiftCoach week — ${report.changes.length} planned changes`
    : "LiftCoach AI coach report";
  return {
    title,
    description:
      "Weekly Hevy coach report: plateaus detected, next loads computed by rules, every change explained. You confirm every write.",
    openGraph: { title, type: "website" },
    twitter: { card: "summary_large_image", title },
  };
}

export default async function ReportPage(
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const report = await getShareReport(token).catch(() => null);
  const unit = await currentUnit();
  if (!report) {
    return (
      <main id="main">
        <h1>Report not found</h1>
        <p className="sub">This share link is invalid or expired.</p>
        <a className="btn" href="/"><Icon name="play" size={17} /> Try the LiftCoach demo</a>
      </main>
    );
  }
  return (
    <main id="main">
      <p className="eyebrow brand-row"><PlateMark size={30} /> LiftCoach AI · coach report</p>
      <h1>{report.username}&apos;s coach week</h1>
      <p className="sub">
        Week of {report.weekLabel} · {report.changes.length} planned changes ·
        computed by deterministic rules from Hevy history, explained change by
        change. Read-only report.
      </p>
      <div className="row"><SummaryStrip changes={report.changes as PlanChange[]} /><UnitToggle unit={unit} /></div>
      {!report.changes.length && (
        <div className="card empty-state"><BarbellIllustration loadKg={60} title="This week" compact /><h3>No planned changes this week</h3>
        <p className="why">Every load holds — sometimes the right coaching call is to repeat and build reps.</p></div>
      )}
      {report.changes.map((c, i) => (
        <div className="card" key={i}>
          <h3>
            <span>{c.title} <span className="badge">{c.routineTitle}</span>{" "}
              <span className={`badge state-${c.state}`}>{stateLabel(c.state)}</span></span>
            <span className={diffClass(c.currentLoadKg, c.targetLoadKg)}>
              <span className="from">{fmtLoad(c.currentLoadKg, unit)}</span>{" → "}
              <span className="to">{toDisplay(c.targetLoadKg, unit)} <span className="unit">{unit}</span> × {c.targetReps}</span>{" "}
              <DeltaChip from={c.currentLoadKg} to={c.targetLoadKg} unit={unit} />
            </span>
          </h3>
          <p className="why">{cannedExplanation(c as PlanChange)}</p>
          <PlateStack title={c.title} loadKg={c.targetLoadKg} />
          <p className="evidence">Data: {c.evidence}</p>
        </div>
      ))}
      <div className="cta" style={{ marginTop: 28 }}>
        <a className="btn" href="/"><Icon name="play" size={17} /> Try the demo</a>
        <a className="btn secondary" href="/api/auth/hevy"><Icon name="connect" size={17} /> Connect your Hevy</a>
      </div>
      <footer><PlateMark size={22} /> LiftCoach AI — reasoning visible, you confirm every write.</footer>
    </main>
  );
}
