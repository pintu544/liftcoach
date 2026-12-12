import type { Metadata } from "next";
import { Icon, PlateMark } from "@/components/Icons";
import SiteFooter from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Terms of Service — LiftCoach AI",
  description: "Terms for using LiftCoach AI, a Hevy Labs entry that computes next week's loads with rules and explains them with AI. You confirm every write.",
};

export default function Terms() {
  return (
    <main id="main">
      <p className="eyebrow brand-row"><PlateMark size={30} /> LiftCoach AI</p>
      <h1>Terms of Service</h1>
      <p className="sub">Effective 12 December 2026. Plain terms, matching how the app actually works.</p>

      <h2 className="icon-heading"><Icon name="dumbbell" size={22} /> What LiftCoach AI is</h2>
      <p className="sub">
        LiftCoach AI is an entry in the Hevy Labs programme, built by Pintu Kumar. It reads your
        Hevy training history, computes next week&apos;s loads with deterministic coaching rules
        (double progression, plateau hold-then-deload, missed-week repeat, plate rounding), and
        uses AI to explain each change and handle adjustment requests such as swaps, time limits,
        equipment limits and deloads. The landing-page demo runs on sample data and needs no
        account; connecting Hevy shows a plan from your real training.
      </p>

      <h2 className="icon-heading"><Icon name="check" size={22} /> You confirm every write</h2>
      <p className="sub">
        Nothing is written back to Hevy until you review the before/after diff and explicitly
        confirm. Before writing, LiftCoach re-checks your current Hevy routines and stops if they
        changed since the proposal (stale-write guard). Each write snapshots the previous routine
        version so you can undo it in one action; if the routine changed after the write, undo
        warns you before overwriting. Creating the optional starter routine also happens only when
        you click to create it.
      </p>

      <h2 className="icon-heading"><Icon name="alert" size={22} /> Not medical advice</h2>
      <p className="sub">
        LiftCoach AI is a training-planning tool, not medical advice, physiotherapy, or a
        substitute for a qualified coach or clinician. Loads are computed from your logged history
        by fixed rules; they cannot know about pain, injury, illness or fatigue you have not
        logged. Train within your ability, stop if something hurts, and get professional advice
        for injuries or health conditions. You are responsible for deciding whether to follow any
        suggested load.
      </p>

      <h2 className="icon-heading"><Icon name="shield" size={22} /> Your Hevy account</h2>
      <p className="sub">
        Connecting uses Hevy OAuth. LiftCoach requests read access to your workouts, routines,
        exercise templates and profile, and write access to routines so confirmed plans can be
        applied. You can revoke access from Hevy at any time; LiftCoach then stops being able to
        read or write your data. LiftCoach is an independent project and is not Hevy, and is not
        endorsed by Hevy beyond participation in the Hevy Labs programme.
      </p>

      <h2 className="icon-heading"><Icon name="share" size={22} /> Share links</h2>
      <p className="sub">
        Share links create a read-only coach report that anyone with the link can view. Only share
        a link if you are comfortable with its contents being visible to whoever receives it.
      </p>

      <h2 className="icon-heading"><Icon name="scale" size={22} /> Cost, availability, liability</h2>
      <p className="sub">
        LiftCoach AI is free to use; it takes no payments and sells nothing. It is provided
        &quot;as is&quot;, without warranties, and may change or stop at any time — it is a
        competition entry, not a guaranteed service. To the extent permitted by law, the builder
        is not liable for losses arising from use of the app or from training decisions you make.
        AI explanations are generated text with numbers injected from the rules engine; if an
        explanation ever disagrees with the diff shown, the diff is what will be written.
      </p>

      <h2 className="icon-heading"><Icon name="connect" size={22} /> Contact</h2>
      <p className="sub">
        Questions about these terms: <a href="mailto:pksharmagh4@gmail.com">pksharmagh4@gmail.com</a>.
        See also the <a href="/privacy">Privacy Policy</a>.
      </p>

      <SiteFooter />
    </main>
  );
}
