// Hand-rolled inline SVG icon system (visual-assets round).
// One grid (24), one stroke (2, round caps/joins), currentColor —
// no icon font, no emoji, no extra dependency. Decorative by default
// (aria-hidden); pass `label` only when the icon alone carries meaning.
import React, { type ReactNode } from "react";

export type IconName =
  | "dumbbell" | "shield" | "spark" | "check" | "undo" | "share"
  | "swap" | "clock" | "equipment" | "trend-down" | "trend-up"
  | "pause" | "connect" | "play" | "arrow-right" | "arrow-up"
  | "arrow-down" | "minus" | "history" | "search" | "list"
  | "scale" | "x" | "plus" | "alert";

const PATHS: Record<IconName, ReactNode> = {
  dumbbell: (<><path d="M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11" /></>),
  shield: (<><path d="M12 3l7 2.5v5.2c0 4.6-3 8.4-7 10.3-4-1.9-7-5.7-7-10.3V5.5L12 3z" /><path d="M9 11.8l2.2 2.2L15.4 9.8" /></>),
  spark: (<><path d="M12 3l1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3z" /><path d="M19 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z" /></>),
  check: (<><path d="M4.5 12.5l5 5L19.5 6.5" /></>),
  undo: (<><path d="M8.5 6L4.5 10l4 4" /><path d="M4.5 10H15a5 5 0 0 1 0 10h-3" /></>),
  share: (<><circle cx="6" cy="12" r="2.6" /><circle cx="17.5" cy="5.5" r="2.6" /><circle cx="17.5" cy="18.5" r="2.6" /><path d="M8.3 10.8l6.9-4M8.3 13.2l6.9 4" /></>),
  swap: (<><path d="M4 7.5h13M13.5 3.5L17.5 7.5l-4 4" /><path d="M20 16.5H7M10.5 12.5l-4 4 4 4" /></>),
  clock: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3.2 2" /></>),
  equipment: (<><path d="M4 8h9M17.5 8H20M4 16h3.5M12 16h8" /><circle cx="15" cy="8" r="2.4" /><circle cx="9.5" cy="16" r="2.4" /></>),
  "trend-down": (<><path d="M3.5 6l5.5 5.5 3.5-3.5 5 5" /><path d="M14 13h4.5v4.5" /></>),
  "trend-up": (<><path d="M3.5 17.5L9 12l3.5 3.5 5-5.5" /><path d="M13.5 10H18v4.5" /></>),
  pause: (<><path d="M9 5v14M15 5v14" /></>),
  connect: (<><path d="M9.5 14.5l5-5" /><path d="M11 6.5l1.8-1.8a4 4 0 0 1 5.7 5.7L16.7 12" /><path d="M13 17.5l-1.8 1.8a4 4 0 0 1-5.7-5.7L7.3 12" /></>),
  play: (<><path d="M8 5.2v13.6c0 .8.9 1.3 1.6.9l10-6.8c.6-.4.6-1.4 0-1.8l-10-6.8C8.9 3.9 8 4.4 8 5.2z" /></>),
  "arrow-right": (<><path d="M4 12h15M14 6l6 6-6 6" /></>),
  "arrow-up": (<><path d="M12 20V5M6 11l6-6 6 6" /></>),
  "arrow-down": (<><path d="M12 4v15M6 13l6 6 6-6" /></>),
  minus: (<><path d="M5 12h14" /></>),
  history: (<><path d="M4.5 5.5A8.5 8.5 0 1 1 3.6 13" /><path d="M3.5 4v5h5M12 8v4.5l3 1.8" /></>),
  search: (<><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></>),
  list: (<><path d="M9 6.5h11M9 12h11M9 17.5h11" /><path d="M4 6.5h.01M4 12h.01M4 17.5h.01" /></>),
  scale: (<><path d="M12 4v13M6 20.5h12M12 6.5L6 8l6-1.5L18 8" /><path d="M6 8L3.8 13a3.4 3.4 0 0 0 4.4 0L6 8zM18 8l-2.2 5a3.4 3.4 0 0 0 4.4 0L18 8z" /></>),
  x: (<><path d="M6 6l12 12M18 6L6 18" /></>),
  plus: (<><path d="M12 5v14M5 12h14" /></>),
  alert: (<><path d="M12 4L2.8 20h18.4L12 4z" /><path d="M12 10v4.5M12 17.4h.01" /></>),
};

export function Icon({
  name, size = 18, className, label,
}: {
  name: IconName; size?: number; className?: string; label?: string;
}) {
  return (
    <svg
      className={className ? `icon ${className}` : "icon"}
      width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
      aria-hidden={label ? undefined : true}
      role={label ? "img" : undefined}
      aria-label={label}
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}

/** Plate logo mark: concentric iron rings, orange core. Brand, not decoration. */
export function PlateMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg
      className={className ? `plate-mark ${className}` : "plate-mark"}
      width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false"
    >
      <circle cx="24" cy="24" r="21" fill="#1a1b1a" stroke="#4a514d" strokeWidth="3" />
      <circle cx="24" cy="24" r="14.5" fill="none" stroke="#333936" strokeWidth="2.5" />
      <circle cx="24" cy="24" r="8" fill="#222423" stroke="#4a514d" strokeWidth="2" />
      <circle cx="24" cy="24" r="3.4" fill="#ff7a1a" />
      <circle cx="24" cy="7.5" r="1.6" fill="#9aa39c" />
      <circle cx="24" cy="40.5" r="1.6" fill="#9aa39c" />
      <circle cx="7.5" cy="24" r="1.6" fill="#9aa39c" />
      <circle cx="40.5" cy="24" r="1.6" fill="#9aa39c" />
    </svg>
  );
}
