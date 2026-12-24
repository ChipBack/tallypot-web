"use client";

import { useEffect, useState } from "react";
import { estimateLedgerTime } from "@/lib/ledger-clock";
import { formatCountdown } from "@/lib/time";
import { ChipRing } from "../ui/chip-ring";
import { Icon } from "../ui/icon";

const PARTS = 24;

/** Time left until `until`, with a ring that empties over `total` seconds. */
export function Countdown({ until, total }: { until: number; total: number }) {
  const [now, setNow] = useState(estimateLedgerTime);

  useEffect(() => {
    const timer = setInterval(() => setNow(estimateLedgerTime()), 250);
    return () => clearInterval(timer);
  }, []);

  const left = Math.max(0, until - now);
  const text = formatCountdown(left);
  return (
    <div className="flex items-center gap-5">
      <ChipRing
        parts={PARTS}
        filled={Math.min(PARTS, Math.ceil((left / total) * PARTS))}
        tone="waiting"
        className="w-20 shrink-0 sm:w-24"
      >
        <Icon name="clock" className="size-7" />
      </ChipRing>
      <p
        role="timer"
        className={`min-w-0 font-semibold tracking-tight tabular-nums ${
          text.length > 7 ? "text-3xl sm:text-4xl" : "text-6xl sm:text-7xl"
        }`}
      >
        {text}
      </p>
    </div>
  );
}
