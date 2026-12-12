import { ImageResponse } from "next/og";
import { getShareReport } from "@/lib/db";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "LiftCoach AI weekly coach report";

export default async function OgImage(
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const report = await getShareReport(token).catch(() => null);
  const clipEarly = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);
  const headline = report
    ? `${clipEarly(report.username, 24)}'s coach week`
    : "LiftCoach AI";
  const clip = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);
  const changes = report?.changes ?? [];
  const up = changes.filter((c) => c.targetLoadKg > c.currentLoadKg).length;
  const down = changes.filter((c) => c.targetLoadKg < c.currentLoadKg).length;
  const hold = changes.length - up - down;
  const lines = changes.slice(0, 4).map((c) => {
    const d = Math.round((c.targetLoadKg - c.currentLoadKg) * 10) / 10;
    const delta = d === 0 ? "hold" : `${d > 0 ? "+" : "−"}${Math.abs(d)} kg`;
    return { text: `${clip(c.title, 28)}: ${c.currentLoadKg} → ${c.targetLoadKg} kg × ${c.targetReps} (${delta})`, d };
  });
  return new ImageResponse(
    (
      <div style={{
        width: "100%", height: "100%", display: "flex", flexDirection: "column",
        background: "#111110", color: "#f2f3ef", padding: 64,
        fontFamily: "sans-serif",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
          <div style={{ width: 104, height: 104, borderRadius: "50%", border: "8px solid #4a514d", background: "#1a1b1a", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ width: 68, height: 68, borderRadius: "50%", border: "6px solid #333936", background: "#222423", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ width: 18, height: 18, borderRadius: "50%", background: "#ff7a1a" }} />
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: 4, color: "#ffa25e" }}>LIFTCOACH AI · COACH REPORT</div>
            <div style={{ fontSize: 64, fontWeight: 700, letterSpacing: -2 }}>{headline}</div>
          </div>
        </div>
        <div style={{ fontSize: 30, color: "#b7bdb8", marginTop: 16 }}>
          Rules decide the loads. AI explains. You confirm every write.
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 44, gap: 14 }}>
          {lines.map((l, i) => (
            <div key={i} style={{ fontSize: 32, color: l.d > 0 ? "#5fd3a5" : l.d < 0 ? "#f0c75e" : "#f2f3ef" }}>{l.text}</div>
          ))}
        </div>
        <div style={{ marginTop: "auto", fontSize: 26, color: "#9aa39c" }}>
          {report ? `${changes.length} exercises reviewed · ${up} progressing · ${hold} holding · ${down} deloading — LiftCoach AI for Hevy` : "LiftCoach AI for Hevy"}
        </div>
      </div>
    ),
    size,
  );
}
