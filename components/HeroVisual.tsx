// Hero product visual (Persuade surface): the product is the picture.
// A loaded barbell drawn as iron plates with stamped kg labels, plus a
// plan-card preview built from the real demo numbers — Dribbble-style
// product presentation without stock athlete photos or fake proof.
import { DeltaChip, platesPerSide } from "@/components/PlanBits";
import { Icon, PlateMark } from "@/components/Icons";
import type { PlanChange } from "@/lib/coach/rules";

const PLATE_H: Record<number, number> = {
  25: 168, 20: 156, 15: 140, 10: 118, 5: 92, 2.5: 72, 1.25: 56,
};
const PLATE_FILL: Record<number, string> = {
  25: "#26292a", 20: "#2c2f2e", 15: "#333634", 10: "#3a3d3a",
  5: "#434642", 2.5: "#4c4f4a", 1.25: "#565950",
};

/** Side-profile loaded barbell. Plates encode the featured demo load. */
export function BarbellIllustration({
  loadKg, title, compact = false,
}: {
  loadKg: number; title: string; compact?: boolean;
}) {
  const plates = platesPerSide(loadKg);
  const shown = plates.length ? plates : [25, 15, 5];
  const label = plates.length
    ? `${title} loaded to ${loadKg} kilograms: per side ${shown.join(", ")} kilograms on a 20 kilogram bar`
    : "Loaded barbell illustration";
  // Plate widths shrink with denomination; stack outward from the collar.
  const widths = shown.map((p) => 16 + p * 0.55);
  const cx = 260, cy = 118;
  const collarX = 118; // distance from centre to collar face
  let xRight = cx + collarX;
  const right = shown.map((p, i) => {
    const x = xRight; xRight += widths[i] + 3;
    return { p, x, w: widths[i] };
  });
  let xLeft = cx - collarX;
  const left = shown.map((p, i) => {
    xLeft -= widths[i] + 3;
    return { p, x: xLeft, w: widths[i] };
  });
  return (
    <svg
      className={compact ? "barbell compact" : "barbell"}
      viewBox="0 0 520 250" role="img" aria-label={label}
    >
      <defs>
        <linearGradient id="iron" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3d403d" />
          <stop offset="45%" stopColor="#242625" />
          <stop offset="100%" stopColor="#171918" />
        </linearGradient>
        <linearGradient id="bar-steel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8b938c" />
          <stop offset="50%" stopColor="#565d58" />
          <stop offset="100%" stopColor="#333936" />
        </linearGradient>
      </defs>
      {/* chalk dust + floor */}
      <g fill="#9aa39c" opacity="0.35" aria-hidden="true">
        <circle cx="96" cy="216" r="2" /><circle cx="150" cy="224" r="1.6" />
        <circle cx="392" cy="220" r="2" /><circle cx="448" cy="214" r="1.5" />
        <circle cx="260" cy="228" r="1.4" />
      </g>
      <line x1="24" y1="232" x2="496" y2="232" stroke="#2e3331" strokeWidth="3" strokeLinecap="round" />
      {/* bar */}
      <rect x="18" y={cy - 5} width="484" height="10" rx="5" fill="url(#bar-steel)" />
      {/* knurling marks */}
      <g stroke="#2e3331" strokeWidth="2" aria-hidden="true">
        {[-72, -56, -40, 40, 56, 72].map((d) => (
          <line key={d} x1={cx + d} y1={cy - 5} x2={cx + d} y2={cy + 5} />
        ))}
      </g>
      {/* centre knurl + orange ring: the one bright accent */}
      <rect x={cx - 26} y={cy - 6} width="52" height="12" rx="4" fill="#3a3f3c" />
      <rect x={cx - 3} y={cy - 8} width="6" height="16" rx="2" fill="#ff7a1a" />
      {/* plates */}
      {[...left, ...right].map(({ p, x, w }, i) => {
        const h = PLATE_H[p] ?? 90;
        return (
          <g key={i}>
            <rect x={x} y={cy - h / 2} width={w} height={h} rx={Math.min(9, w / 2)}
              fill={PLATE_FILL[p] ?? "url(#iron)"} stroke="#4a514d" strokeWidth="1.6" />
            <rect x={x + 3} y={cy - h / 2 + 7} width={Math.max(3, w - 6)} height={h - 14} rx="5"
              fill="none" stroke="#171918" strokeWidth="1.4" opacity="0.65" />
            <text x={x + w / 2} y={cy - h / 2 + 20} textAnchor="middle"
              fontSize={p >= 10 ? 13 : 10.5} fontWeight="800" fill="#c8cec9"
              style={{ fontVariantNumeric: "tabular-nums" }}>{p}</text>
            <text x={x + w / 2} y={cy + h / 2 - 10} textAnchor="middle"
              fontSize="8.5" fontWeight="700" letterSpacing="1" fill="#9aa39c">KG</text>
          </g>
        );
      })}
      {/* collars */}
      <rect x={cx + collarX - 13} y={cy - 21} width="12" height="42" rx="4" fill="#454a46" stroke="#5b625c" strokeWidth="1.4" />
      <rect x={cx - collarX + 1} y={cy - 21} width="12" height="42" rx="4" fill="#454a46" stroke="#5b625c" strokeWidth="1.4" />
      {/* load annotation */}
      <g aria-hidden="true">
        <line x1={cx} y1={cy - 96} x2={cx} y2={cy - 76} stroke="#ff7a1a" strokeWidth="2" />
        <text x={cx} y={cy - 104} textAnchor="middle" fontSize="17" fontWeight="800"
          fill="#ffa25e" style={{ fontVariantNumeric: "tabular-nums" }}>
          {loadKg} kg
        </text>
      </g>
      <text x={cx} y="248" textAnchor="middle" fontSize="11" fill="#9aa39c">
        per side {shown.join(" + ")} · 20 kg bar
      </text>
    </svg>
  );
}

/** Screenshot-style plan preview using the live demo plan numbers. */
export function AppPreview({ changes }: { changes: PlanChange[] }) {
  const rows = changes.slice(0, 4);
  const up = changes.filter((c) => c.targetLoadKg > c.currentLoadKg).length;
  const down = changes.filter((c) => c.targetLoadKg < c.currentLoadKg).length;
  const hold = changes.length - up - down;
  return (
    <div className="app-preview" aria-label="Preview of the demo plan below">
      <div className="preview-head">
        <PlateMark size={26} />
        <div>
          <strong>Next week&apos;s plan</strong>
          <span>Demo lifter · sample data</span>
        </div>
        <span className="preview-live"><span className="live-dot" aria-hidden="true" />live demo</span>
      </div>
      <div className="preview-summary">
        <span><Icon name="dumbbell" size={15} /> {changes.length} reviewed</span>
        <span className="up"><Icon name="trend-up" size={15} /> {up} up</span>
        <span><Icon name="pause" size={15} /> {hold} hold</span>
        <span className="down"><Icon name="trend-down" size={15} /> {down} deload</span>
      </div>
      <ul className="preview-rows">
        {rows.map((c) => (
          <li key={`${c.routineId}-${c.exerciseId}`}>
            <span className="preview-title">{c.title}</span>
            <span className="preview-load">
              <span className="from">{c.currentLoadKg}</span>
              <Icon name="arrow-right" size={14} className="preview-arrow" />
              <strong>{c.targetLoadKg} kg × {c.targetReps}</strong>
              <DeltaChip from={c.currentLoadKg} to={c.targetLoadKg} />
            </span>
          </li>
        ))}
      </ul>
      <p className="preview-foot">
        <Icon name="shield" size={15} /> Rules set every load · you confirm the write
      </p>
    </div>
  );
}
