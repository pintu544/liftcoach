import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "LiftCoach AI — next week's loads, decided by rules";

/** Plate mark drawn with nested rings (ImageResponse-safe). */
function PlateMark({ d = 120 }: { d?: number }) {
  const ring = (size: number, border: string, bg: string) => ({
    width: size, height: size, borderRadius: "50%",
    border: `${Math.max(3, size / 14)}px solid ${border}`, background: bg,
    display: "flex", alignItems: "center", justifyContent: "center",
  } as const);
  return (
    <div style={ring(d, "#4a514d", "#1a1b1a")}>
      <div style={ring(d * 0.68, "#333936", "#222423")}>
        <div style={{
          width: d * 0.16, height: d * 0.16, borderRadius: "50%", background: "#ff7a1a",
        }} />
      </div>
    </div>
  );
}

export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{
        width: "100%", height: "100%", display: "flex", flexDirection: "column",
        background: "#111110", color: "#f2f3ef", padding: 64, fontFamily: "sans-serif",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <PlateMark />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: 4, color: "#ffa25e" }}>
              LIFTCOACH AI · FOR HEVY
            </div>
            <div style={{ fontSize: 68, fontWeight: 800, letterSpacing: -2, lineHeight: 1.05 }}>
              Next week&apos;s loads, decided by rules.
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 18, marginTop: 52 }}>
          {[
            ["Squat", "95 → 97.5 kg", "#5fd3a5"],
            ["Bench Press", "60 → 55 kg", "#f0c75e"],
            ["Deadlift", "122.5 kg hold", "#f2f3ef"],
          ].map(([name, load, colour]) => (
            <div key={name} style={{
              display: "flex", flexDirection: "column", gap: 6, flex: 1,
              border: "2px solid #2e3331", borderRadius: 20, padding: "24px 28px",
              background: "#1a1b1a",
            }}>
              <div style={{ fontSize: 28, color: "#b7bdb8" }}>{name}</div>
              <div style={{ fontSize: 40, fontWeight: 800, color: colour }}>{load}</div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: "auto", fontSize: 30, color: "#9aa39c" }}>
          Rules decide loads · AI explains · you confirm every write · live demo, no sign-in
        </div>
      </div>
    ),
    size,
  );
}
