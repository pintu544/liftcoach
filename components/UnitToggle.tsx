"use client";

import { useRouter } from "next/navigation";

/** kg/lb display toggle; loads are stored/computed in kg, shown converted. */
export default function UnitToggle({ unit }: { unit: "kg" | "lb" }) {
  const router = useRouter();
  const set = (u: "kg" | "lb") => {
    document.cookie = `liftcoach_unit=${u}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    router.refresh();
  };
  return (
    <span className="unit-toggle" role="group" aria-label="Weight unit">
      {(["kg", "lb"] as const).map((u) => (
        <button
          key={u}
          type="button"
          className={unit === u ? "chip active" : "chip"}
          aria-pressed={unit === u}
          onClick={() => set(u)}
        >
          {u}
        </button>
      ))}
    </span>
  );
}
