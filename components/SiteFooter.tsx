import { PlateMark } from "@/components/Icons";

export default function SiteFooter({ note }: { note?: string }) {
  return (
    <footer>
      <PlateMark size={22} />
      <span>
        LiftCoach AI — reasoning visible, you confirm every write.
        {note ? ` ${note}` : ""}
      </span>
      <nav aria-label="Legal" style={{ display: "inline-flex", gap: 14 }}>
        <a href="/terms">Terms</a>
        <a href="/privacy">Privacy</a>
      </nav>
    </footer>
  );
}
