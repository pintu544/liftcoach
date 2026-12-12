"use client";

import { useState } from "react";

interface Proposal {
  from: string;
  to: string;
  loadKg: number;
  reps: number;
  basedOn: string;
  note: string;
}

export default function AdjustBox() {
  const [request, setRequest] = useState("");
  const [steps, setSteps] = useState<string[]>([]);
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [busy, setBusy] = useState(false);
  const [applied, setApplied] = useState(false);

  async function adjust() {
    setBusy(true);
    setProposal(null);
    setSteps([]);
    try {
      const res = await fetch("/api/demo/adjust", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request }),
      });
      const data = await res.json();
      setSteps(data.steps ?? [data.error ?? "Something went wrong."]);
      setProposal(data.proposal ?? null);
    } finally {
      setBusy(false);
    }
  }

  async function apply() {
    setBusy(true);
    try {
      await fetch("/api/demo/apply", { method: "POST" });
      setApplied(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h2>Ask the coach to adjust</h2>
      <div className="row">
        <input
          type="text"
          value={request}
          onChange={(e) => setRequest(e.target.value)}
          placeholder='Try: "my shoulder hurts, swap overhead press"'
          onKeyDown={(e) => e.key === "Enter" && adjust()}
        />
        <button onClick={adjust} disabled={busy || !request.trim()}>
          {busy ? "Thinking…" : "Adjust"}
        </button>
      </div>
      {steps.length > 0 && (
        <ol className="steps">
          {steps.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      )}
      {proposal && (
        <div className="card" style={{ marginTop: 16 }}>
          <h3>
            {proposal.from} → {proposal.to}
            <span className="diff">
              <span className="to">
                {proposal.loadKg} kg × {proposal.reps}
              </span>
            </span>
          </h3>
          <p className="why">{proposal.note}</p>
          <p className="evidence">Load derived from: {proposal.basedOn}. Nothing applies until you confirm.</p>
        </div>
      )}
      <div className="row">
        <button onClick={apply} disabled={busy || applied}>
          {applied ? "Applied (simulated in demo)" : "Confirm & apply plan to Hevy"}
        </button>
      </div>
    </section>
  );
}
