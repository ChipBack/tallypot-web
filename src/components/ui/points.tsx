import type { ReactNode } from "react";

/** A short list of things to know, given as `li` elements. */
export function Points({ children }: { children: ReactNode }) {
  return (
    <ul className="list-disc space-y-2 pl-5 text-pretty marker:text-muted">
      {children}
    </ul>
  );
}
