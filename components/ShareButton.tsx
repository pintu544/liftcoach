"use client";
import { useState } from "react";
import { Icon } from "@/components/Icons";

export default function ShareButton({ label = "Share this week's coach report" }: { label?: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function share() {
    setBusy(true); setError(null);
    try {
      const res = await fetch("/api/share", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.url) { setError(data.error ?? "Could not create the share link. Try again."); return; }
      if (data.url) {
        setUrl(data.url);
        try { await navigator.clipboard.writeText(data.url); setCopied(true); } catch { /* link shown */ }
      }
    } catch { setError("Could not create the share link. Check your connection and try again."); }
    finally { setBusy(false); }
  }
  return (
    <span>
      <button type="button" className="secondary" onClick={share} disabled={busy}>
        <Icon name="share" size={16} /> {busy ? "Creating link…" : label}
      </button>
      {error && <span className="notice" role="alert" style={{ display: "block" }}>{error}</span>}
      {url && (
        <span style={{ display: "block", marginTop: 10 }}>
          <a className="share-url" href={url}>{url}</a>
          {copied && <span className="evidence" role="status"> — copied to clipboard</span>}
        </span>
      )}
    </span>
  );
}
