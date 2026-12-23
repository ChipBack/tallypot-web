import type { ReactNode } from "react";

const TONES = {
  info: { style: "bg-background text-text", role: "status" },
  success: { style: "bg-primary-soft text-primary-hover", role: "status" },
  warning: { style: "bg-warning-soft text-warning", role: "status" },
  error: { style: "bg-danger-soft text-danger", role: "alert" },
} as const;

/** A message about what happened. Screen readers announce it. */
export function Notice({
  tone,
  children,
}: {
  tone: keyof typeof TONES;
  children: ReactNode;
}) {
  const { style, role } = TONES[tone];
  return (
    <div role={role} className={`rounded-control px-4 py-3 ${style}`}>
      {children}
    </div>
  );
}
