import type { ReactNode } from "react";
import { Icon } from "./icon";

const TONES = {
  info: {
    style: "border-border bg-raised/60 text-text",
    icon: "info",
    role: "status",
  },
  success: {
    style: "border-success/30 bg-success-soft text-success",
    icon: "check",
    role: "status",
  },
  warning: {
    style: "border-warning/35 bg-warning-soft text-warning",
    icon: "warning",
    role: "status",
  },
  error: {
    style: "border-danger bg-danger-soft text-danger",
    icon: "error",
    role: "alert",
  },
} as const;

/** A message about what happened. Screen readers announce it. */
export function Notice({
  tone,
  children,
}: {
  tone: keyof typeof TONES;
  children: ReactNode;
}) {
  const { style, icon, role } = TONES[tone];
  return (
    <div
      role={role}
      className={`flex gap-3 rounded-control border px-4 py-3 text-pretty ${style}`}
    >
      <Icon name={icon} className="mt-0.5 size-5" />
      <div className="min-w-0 flex-1 wrap-anywhere">{children}</div>
    </div>
  );
}
