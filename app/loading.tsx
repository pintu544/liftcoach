export default function Loading() {
  return (
    <main id="main" aria-busy="true">
      <p className="eyebrow">LiftCoach AI</p>
      <h1>Loading your plan…</h1>
      <p className="sub" role="status">Reading Hevy history and computing next week with the rules.</p>
      <div className="summary-strip" aria-hidden="true">
        {[0,1,2,3].map((i) => <div key={i}><div className="skeleton-bar" /><div className="skeleton-bar short" /></div>)}
      </div>
      {[0,1,2].map((i) => (
        <div className="card" key={i} aria-hidden="true">
          <div className="skeleton-bar" /><div className="skeleton-bar short" />
        </div>
      ))}
    </main>
  );
}
