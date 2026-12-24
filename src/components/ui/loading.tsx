import type { ReactNode } from "react";
import { Mark } from "./mark";

/** Something is on its way. The words say what, and how long if it can be slow. */
export function Loading({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="flex items-center gap-4 rounded-card border border-border p-5 text-pretty text-muted"
    >
      <Mark className="size-8 motion-safe:animate-pulse" />
      <p className="min-w-0">{children}</p>
    </div>
  );
}
