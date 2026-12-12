import type { Metadata } from "next";
import { Icon, PlateMark } from "@/components/Icons";
import SiteFooter from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Privacy Policy — LiftCoach AI",
  description: "What LiftCoach AI reads from Hevy, what it stores (encrypted tokens in Neon Postgres), how AI providers are used, and that your data is never sold.",
};

export default function Privacy() {
  return (
    <main id="main">
      <p className="eyebrow brand-row"><PlateMark size={30} /> LiftCoach AI</p>
      <h1>Privacy Policy</h1>
      <p className="sub">Effective 12 December 2026. What the app reads, stores and shares — and what it never does.</p>

      <h2 className="icon-heading"><Icon name="connect" size={22} /> What LiftCoach reads from Hevy</h2>
      <p className="sub">
        When you connect Hevy via OAuth, LiftCoach requests read access to your workouts, routines,
        exercise templates and profile (username), and write access to routines. It reads roughly
        the last 8 weeks of workouts plus your current routines to compute next week&apos;s plan.
        Routine write access is used only when you confirm a change, create the optional starter
        routine, or undo a write. The demo on the landing page uses sample data and reads nothing
        about you.
      </p>

      <h2 className="icon-heading"><Icon name="shield" size={22} /> What is stored</h2>
      <p className="sub">
        LiftCoach stores your Hevy OAuth tokens encrypted (AES-256-GCM) in a Neon Postgres
        database, so it can fetch your data when you return; tokens are refreshed and rotated
        automatically. It also stores plan snapshots needed for undo, and share-report contents for
        links you create. A signed session cookie keeps you signed in, and a small cookie remembers
        your kg/lb preference. There are no advertising or cross-site tracking cookies. Your data
        is never sold, and there are no payments in the app.
      </p>

      <h2 className="icon-heading"><Icon name="spark" size={22} /> How AI providers are used</h2>
      <p className="sub">
        Loads are decided by deterministic rules in code, not by a model. To explain changes and
        handle adjustment requests, workout-derived plan facts (exercise names, loads, reps, and
        the reasoning the rules produced) may be sent to an AI provider — currently Nebius, with
        FastRouter and Google Gemini as fallbacks — to generate the explanation text. Your Hevy
        tokens, email and credentials are never sent to AI providers. If the AI is unavailable or
        its numbers do not match the rules output, LiftCoach falls back to a deterministic rules
        summary and labels it as such.
      </p>

      <h2 className="icon-heading"><Icon name="share" size={22} /> Share links</h2>
      <p className="sub">
        A share link is a read-only coach report: anyone with the link can view the plan summary it
        contains, including your Hevy username. Links are created only when you click share. Treat
        a share link like a screenshot you chose to post.
      </p>

      <h2 className="icon-heading"><Icon name="undo" size={22} /> Undo snapshots and retention</h2>
      <p className="sub">
        Before each confirmed write, the previous routine version is snapshotted so undo can restore
        it. Snapshots and share reports are kept while the app operates so undo and your links keep
        working. Revoking LiftCoach&apos;s access in Hevy immediately stops all reading and writing;
        to request deletion of stored data (tokens, snapshots, share reports), email the contact
        below and it will be removed.
      </p>

      <h2 className="icon-heading"><Icon name="scale" size={22} /> Your choices</h2>
      <p className="sub">
        You can use the demo without an account, disconnect Hevy at any time from Hevy&apos;s own
        settings, and ask for your stored data to be deleted. LiftCoach AI is a Hevy Labs entry by
        Pintu Kumar, provided free with no payments and no sale of data. If this policy changes,
        the effective date above will change with it.
      </p>

      <h2 className="icon-heading"><Icon name="connect" size={22} /> Contact</h2>
      <p className="sub">
        Privacy questions or deletion requests:{" "}
        <a href="mailto:pksharmagh4@gmail.com">pksharmagh4@gmail.com</a>. See also the{" "}
        <a href="/terms">Terms of Service</a>.
      </p>

      <SiteFooter />
    </main>
  );
}
