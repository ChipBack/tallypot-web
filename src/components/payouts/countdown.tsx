"use client";

import { useEffect, useState } from "react";
import { estimateLedgerTime } from "@/lib/ledger-clock";
import { formatCountdown } from "@/lib/time";

/** Time left until `until`, with a bar that empties over `total` seconds. */
export function Countdown({ until, total }: { until: number; total: number }) {
  const [now, setNow] = useState(estimateLedgerTime);

  useEffect(() => {
    const timer = setInterval(() => setNow(estimateLedgerTime()), 250);
    return () => clearInterval(timer);
  }, []);

  const left = Math.max(0, until - now);
  return (
    <div className="space-y-3">
      <p
        role="timer"
        className="text-6xl font-bold tracking-tight tabular-nums sm:text-7xl"
      >
        {formatCountdown(left)}
      </p>
      <div
        aria-hidden="true"
        className="h-2 overflow-hidden rounded-full bg-warning/20"
      >
        <div
          className="h-full rounded-full bg-warning motion-safe:transition-[width] motion-safe:duration-1000 motion-safe:ease-linear"
          style={{ width: `${Math.min(100, (left / total) * 100)}%` }}
        />
      </div>
    </div>
  );
}
