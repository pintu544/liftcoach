import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://liftcoach-gamma.vercel.app"),
  title: "LiftCoach AI — your Hevy coach",
  description:
    "AI coach that reads your Hevy history, explains every change, and writes next week's routine back — you confirm every write.",
  openGraph: {
    title: "LiftCoach AI — next week's loads, decided by rules",
    description: "Rules decide loads, AI explains, you confirm every write. Live demo, no sign-in.",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "LiftCoach AI — your Hevy coach" },
};

export const viewport: Viewport = {
  width: "device-width", initialScale: 1, themeColor: "#111110",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body><a className="skip-link" href="#main">Skip to content</a>{children}</body>
    </html>
  );
}
