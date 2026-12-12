import { demoSource } from "@/lib/demo";
import { buildPlan } from "@/lib/coach/plan";
import { cannedExplanation } from "@/lib/coach/explain";
import AdjustBox from "@/components/AdjustBox";

// Demo is the front door: server-rendered plan + diff, no sign-in.
// Explanations render instantly from code-injected numbers; live AI
// runs in the adjust flow below.
export default async function Home() {
  const changes = await buildPlan(demoSource);
  return (
    <main>
      <h1>LiftCoach AI</h1>
      <p className="sub">
        Your Hevy coach: reads 8 weeks of training, detects plateaus, computes
        next week with deterministic rules, explains every change — and writes
        it back only when you confirm. This is a live demo on sample data.
      </p>
      <div className="cta">
        <a className="btn" href="#plan">Try the demo</a>
        <a className="btn secondary" href="/api/auth/hevy">Connect Hevy</a>
      </div>

      <h2 id="plan">Next week&apos;s plan — before / after</h2>
      {changes.map((c) => (
        <div className="card" key={`${c.routineId}-${c.exerciseId}`}>
          <h3>
            <span>
              {c.title} <span className="badge">{c.routineTitle}</span>{" "}
              <span className="badge">{c.state}</span>
            </span>
            <span className="diff">
              <span className="from">{c.currentLoadKg} kg</span>{" → "}
              <span className="to">
                {c.targetLoadKg} kg × {c.targetReps}
              </span>
            </span>
          </h3>
          <p className="why">{cannedExplanation(c)}</p>
          <p className="evidence">Data: {c.evidence}</p>
        </div>
      ))}

      <AdjustBox />
    </main>
  );
}
