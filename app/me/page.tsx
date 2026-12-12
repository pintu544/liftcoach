import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { getAccessToken } from "@/lib/db";
import { hevySource } from "@/lib/hevy";
import { buildPlan } from "@/lib/coach/plan";
import { cannedExplanation } from "@/lib/coach/explain";

function sessionUserId(value: string | undefined): number | null {
  if (!value) return null;
  const [id, sig] = value.split(".");
  const expected = createHmac("sha256", process.env.SESSION_SECRET ?? "")
    .update(id)
    .digest("hex");
  if (!sig || sig.length !== expected.length) return null;
  return timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
    ? Number(id)
    : null;
}

export default async function Me() {
  const jar = await cookies();
  const userId = sessionUserId(jar.get("liftcoach_session")?.value);
  if (!userId) {
    return (
      <main>
        <h1>Connect Hevy</h1>
        <p className="sub">Sign in with Hevy to see your real plan.</p>
        <a className="btn" href="/api/auth/hevy">Connect Hevy</a>
      </main>
    );
  }
  const token = await getAccessToken(userId);
  if (!token) {
    return (
      <main>
        <h1>Session expired</h1>
        <p className="sub">Reconnect Hevy to continue.</p>
        <a className="btn" href="/api/auth/hevy">Connect Hevy</a>
      </main>
    );
  }
  const source = hevySource(token);
  const [profile, workouts, routines] = await Promise.all([
    source.getProfile(),
    source.getWorkouts(8),
    source.getRoutines(),
  ]);
  const coldStart = workouts.length < 3;
  const changes = routines.length ? await buildPlan(source) : [];

  return (
    <main>
      <h1>Your plan, {profile.username}</h1>
      <p className="sub">
        {workouts.length} workouts in the last 8 weeks · {routines.length} routines
        {coldStart && " · cold start: starter plan from your routines"}
      </p>
      {!routines.length && (
        <div className="card">
          <h3>No routines yet</h3>
          <p className="why">
            Create a routine in Hevy (or confirm here to create a starter
            routine) and LiftCoach will plan your progression.
          </p>
        </div>
      )}
      {changes.map((c) => (
        <div className="card" key={`${c.routineId}-${c.exerciseId}`}>
          <h3>
            <span>
              {c.title} <span className="badge">{c.routineTitle}</span>{" "}
              <span className="badge">{c.state}</span>
            </span>
            <span className="diff">
              <span className="from">{c.currentLoadKg} kg</span>{" → "}
              <span className="to">{c.targetLoadKg} kg × {c.targetReps}</span>
            </span>
          </h3>
          <p className="why">{cannedExplanation(c)}</p>
          <p className="evidence">Data: {c.evidence}</p>
        </div>
      ))}
    </main>
  );
}
