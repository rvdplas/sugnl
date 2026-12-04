"use client";

import { setBattleOff, useBattleOff } from "@/components/christmas/battleSetting";

/** Switches the Christmas battle off and on (WCAG 2.2.2: moving content must be possible to stop). */
export default function BattleToggle() {
  const off = useBattleOff();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={!off}
      aria-label="Christmas battle"
      title={off ? "Start the Christmas battle" : "Stop the Christmas battle"}
      onClick={() => setBattleOff(!off)}
      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-(--nav-line) text-(--nav-text) transition-opacity hover:opacity-80"
    >
      <svg viewBox="0 0 24 24" className={`h-5 w-5 ${off ? "opacity-40" : ""}`} fill="none" aria-hidden="true">
        <path
          d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5M3.6 10.2l3.4-.9-.9-3.4M20.4 13.8l-3.4.9.9 3.4M3.6 13.8l3.4.9-.9 3.4M20.4 10.2l-3.4-.9.9-3.4"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {off && <path d="M4 20 20 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
      </svg>
    </button>
  );
}
