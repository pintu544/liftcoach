import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://liftcoach-gamma.vercel.app"),
  title: "LiftCoach AI — your Hevy coach",
  description:
    "AI coach that reads your Hevy history, explains every change, and writes next week's routine back — you confirm every write.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
