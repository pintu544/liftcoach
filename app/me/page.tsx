import { currentUserId } from "@/lib/session";
import { getAccessToken } from "@/lib/db";
import { hevySource } from "@/lib/hevy";
import { planFrom } from "@/lib/coach/plan";
import { cannedExplanation } from "@/lib/coach/explain";
import AdjustBox from "@/components/AdjustBox";
import ShareButton from "@/components/ShareButton";
import StarterButton from "@/components/StarterButton";
import { DeltaChip, PlateStack, diffClass, SummaryStrip, stateLabel } from "@/components/PlanBits";

// Operate surface: scanable plan, exact diffs, agent steps, confirm.
export default async function Me() {
  const userId = await currentUserId();
  if (!userId) {
    return (
      <main id="main">
        <h1>Connect Hevy</h1>
        <p className="sub">Sign in with Hevy to see your real plan.</p>
        <a className="btn" href="/api/auth/hevy">Connect Hevy</a>
      </main>
    );
  }
  const token = await getAccessToken(userId);
  if (!token) {
    return (
      <main id="main">
        <h1>Session expired</h1>
        <p className="sub">Reconnect Hevy to continue.</p>
        <a className="btn" href="/api/auth/hevy">Connect Hevy</a>
      </main>
    );
  }
  const source = hevySource(token);
  let profile, workouts, routines;
  try {
    [profile, workouts, routines] = await Promise.all([
      source.getProfile(), source.getWorkouts(8), source.getRoutines(),
    ]);
  } catch {
    return (
      <main id="main">
        <h1>Could not load your Hevy data</h1>
        <p className="sub">Hevy did not answer just now. Nothing was changed — reload, or reconnect if it keeps happening.</p>
        <div className="cta">
          <a className="btn" href="/me">Reload my plan</a>
          <a className="btn secondary" href="/api/auth/hevy">Reconnect Hevy</a>
        </div>
      </main>
    );
  }
  const coldStart = workouts.length < 3;
  // Plan from the already-fetched data — no second round of Hevy calls.
  const changes = routines.length ? planFrom(workouts, routines) : [];

  return (
    <main id="main">
      <h1>Your plan, {profile.username}</h1>
      <p className="sub">
        {workouts.length} workouts in the last 8 weeks · {routines.length} routines
        {coldStart && " · cold start: starter plan from your routines"}
      </p>

      <SummaryStrip changes={changes} />
      {!routines.length && (
        <div className="card empty-state">
          <div className="plates" aria-hidden="true"><span className="plate p25">25</span><span className="plate p15">15</span><span className="bar" /></div>
          <h3>No routines yet</h3>
          <p className="why">
            LiftCoach needs a routine to plan progression against. Create the
            starter routine below, or make your own in Hevy — either way you
            reach a real diff in about two minutes.
          </p>
          <div className="row"><StarterButton /></div>
        </div>
      )}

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

      {routines.length > 0 && (
        <AdjustBox
          adjustEndpoint="/api/me/adjust"
          applyEndpoint="/api/me/apply"
          undoEndpoint="/api/me/undo"
          simulated={false}
        />
      )}

      {changes.length > 0 && (
        <>
          <h2>Share the week</h2>
          <ShareButton />
        </>
      )}
      <footer>LiftCoach AI — reasoning visible, you confirm every write.</footer>
    </main>
  );
}
