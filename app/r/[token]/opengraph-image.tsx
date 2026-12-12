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
  const headline = report
    ? `${report.username}'s coach week`
    : "LiftCoach AI";
  const lines = (report?.changes ?? []).slice(0, 4).map(
    (c) => `${c.title}: ${c.currentLoadKg} → ${c.targetLoadKg} kg × ${c.targetReps} (${c.state})`,
  );
  return new ImageResponse(
    (
      <div style={{
        width: "100%", height: "100%", display: "flex", flexDirection: "column",
        background: "#0c0f14", color: "#eef2f7", padding: 64,
        fontFamily: "sans-serif",
      }}>
        <div style={{ fontSize: 64, fontWeight: 700, letterSpacing: -2 }}>{headline}</div>
        <div style={{ fontSize: 30, color: "#a7b4c4", marginTop: 16 }}>
          Rules decide the loads. AI explains. You confirm every write.
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 44, gap: 14 }}>
          {lines.map((l, i) => (
            <div key={i} style={{ fontSize: 32, color: "#3fb68b" }}>{l}</div>
          ))}
        </div>
        <div style={{ marginTop: "auto", fontSize: 26, color: "#8296ab" }}>
          LiftCoach AI for Hevy
        </div>
      </div>
    ),
    size,
  );
}
