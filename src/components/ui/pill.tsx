import type { ReactNode } from "react";
import { Icon, type IconName } from "./icon";

const TONES = {
  neutral: "border-border bg-raised text-text",
  good: "border-success/30 bg-success-soft text-success",
  waiting: "border-warning/35 bg-warning-soft text-warning",
  bad: "border-danger/60 bg-danger-soft text-danger",
};

/** Screens name an icon by its character, and we draw it the same everywhere. */
const ICONS: Record<string, IconName> = {
  "✓": "check",
  "✕": "cross",
  "○": "circle",
  "↩": "return",
  "★": "star",
  "–": "minus",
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
  const drawn = ICONS[icon];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium ${TONES[tone]}`}
    >
      {drawn ? (
        <Icon name={drawn} className="size-4" />
      ) : (
        <span aria-hidden="true">{icon}</span>
      )}
      {children}
    </span>
  );
}
