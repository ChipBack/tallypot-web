import type { ReactNode } from "react";

const TONES = {
  neutral: "bg-background text-text",
  good: "bg-primary-soft text-primary-hover",
  waiting: "bg-warning-soft text-warning",
  bad: "bg-danger-soft text-danger",
};

export interface PillStyle {
  tone: keyof typeof TONES;
  icon: string;
}

/** A short status. The icon and words carry the meaning, not just the colour. */
export function Pill({
  tone,
  icon,
  children,
}: PillStyle & { children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold ${TONES[tone]}`}
    >
      <span aria-hidden="true">{icon}</span>
      {children}
    </span>
  );
}
