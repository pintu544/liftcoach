"use client";
import { useState } from "react";
import { Icon } from "@/components/Icons";

// Explicit-consent starter routine creation. Never auto-creates.
export default function StarterButton() {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");
  async function create() {
    setState("busy");
    try {
      const res = await fetch("/api/me/starter", { method: "POST" });
      const data = await res.json();
      if (!res.ok) { setState("error"); setMsg(data.error ?? "Could not create starter routine."); return; }
      setState("done");
    } catch { setState("error"); setMsg("Could not reach Hevy."); }
  }
  if (state === "done") {
    return <p className="why" role="status"><Icon name="check" size={16} /> Starter routine created in Hevy. <a href="/me" style={{ color: "var(--accent-text)" }}>Reload to see your plan</a>.</p>;
  }
  return (
    <span>
      <button type="button" onClick={create} disabled={state === "busy"}>
        <Icon name="dumbbell" size={17} /> {state === "busy" ? "Creating…" : "Create my starter routine in Hevy"}
      </button>
      <span className="evidence" style={{ display: "block", marginTop: 8 }}>
        Squat, bench press and row at conservative starting loads. Only created when you click.
      </span>
      {state === "error" && <span className="notice" role="alert" style={{ display: "block" }}>{msg} Nothing was created — you can try again.</span>}
    </span>
  );
}
