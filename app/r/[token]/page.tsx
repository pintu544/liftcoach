import type { Metadata } from "next";
import { getShareReport } from "@/lib/db";
import { cannedExplanation } from "@/lib/coach/explain";
import type { PlanChange } from "@/lib/coach/rules";
import { DeltaChip, PlateStack, SummaryStrip, diffClass, stateLabel } from "@/components/PlanBits";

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
  if (!report) {
    return (
      <main id="main">
        <h1>Report not found</h1>
        <p className="sub">This share link is invalid or expired.</p>
        <a className="btn" href="/">Try the LiftCoach demo</a>
      </main>
    );
  }
  return (
    <main id="main">
      <p className="eyebrow">LiftCoach AI · coach report</p>
      <h1>{report.username}&apos;s coach week</h1>
      <p className="sub">
        Week of {report.weekLabel} · {report.changes.length} planned changes ·
        computed by deterministic rules from Hevy history, explained change by
        change. Read-only report.
      </p>
      <SummaryStrip changes={report.changes as PlanChange[]} />
      {!report.changes.length && (
        <div className="card empty-state"><h3>No planned changes this week</h3>
        <p className="why">Every load holds — sometimes the right coaching call is to repeat and build reps.</p></div>
      )}
      {report.changes.map((c, i) => (
        <div className="card" key={i}>
          <h3>
            <span>{c.title} <span className="badge">{c.routineTitle}</span>{" "}
              <span className={`badge state-${c.state}`}>{stateLabel(c.state)}</span></span>
            <span className={diffClass(c.currentLoadKg, c.targetLoadKg)}>
              <span className="from">{c.currentLoadKg} kg</span>{" → "}
              <span className="to">{c.targetLoadKg} <span className="unit">kg</span> × {c.targetReps}</span>{" "}
              <DeltaChip from={c.currentLoadKg} to={c.targetLoadKg} />
            </span>
          </h3>
          <p className="why">{cannedExplanation(c as PlanChange)}</p>
          <PlateStack title={c.title} loadKg={c.targetLoadKg} />
          <p className="evidence">Data: {c.evidence}</p>
        </div>
      ))}
      <div className="cta" style={{ marginTop: 28 }}>
        <a className="btn" href="/">Try the demo</a>
        <a className="btn secondary" href="/api/auth/hevy">Connect your Hevy</a>
      </div>
      <footer>LiftCoach AI — reasoning visible, you confirm every write.</footer>
    </main>
  );
}
