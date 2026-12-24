"use client";

import { Button } from "./button";

/** Opens the device's own share menu. Shows nothing in browsers without one. */
export function ShareButton({ text, label }: { text: string; label: string }) {
  if (!("share" in navigator)) return null;
  return (
    // Closing the menu counts as an error, and there is nothing to say about it.
    <Button onClick={() => navigator.share({ text }).catch(() => {})}>
      {label}
    </Button>
  );
}
