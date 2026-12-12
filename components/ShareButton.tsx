"use client";
import { useState } from "react";

export default function ShareButton({ label = "Share this week's coach report" }: { label?: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  async function share() {
    setBusy(true);
    try {
      const res = await fetch("/api/share", { method: "POST" });
      const data = await res.json();
      if (data.url) {
        setUrl(data.url);
        try { await navigator.clipboard.writeText(data.url); setCopied(true); } catch { /* link shown */ }
      }
    } finally { setBusy(false); }
  }
  return (
    <span>
      <button type="button" className="secondary" onClick={share} disabled={busy}>
        {busy ? "Creating link…" : label}
      </button>
      {url && (
        <span style={{ display: "block", marginTop: 10 }}>
          <a className="share-url" href={url}>{url}</a>
          {copied && <span className="evidence"> — copied to clipboard</span>}
        </span>
      )}
    </span>
  );
}
