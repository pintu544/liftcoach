"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main id="main">
      <h1>Something broke on our side</h1>
      <p className="sub">Nothing was written to Hevy. Retry, or start from the demo.</p>
      <div className="cta">
        <button type="button" onClick={reset}>Retry</button>
        <a className="btn secondary" href="/">Try the demo</a>
      </div>
    </main>
  );
}
