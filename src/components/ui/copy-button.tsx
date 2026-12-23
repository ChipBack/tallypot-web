"use client";

import { useState } from "react";
import { Button } from "./button";

/** Copies text that is also shown on the page, in case copying fails. */
export function CopyButton({ text, label }: { text: string; label: string }) {
  const [message, setMessage] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setMessage("Copied");
    } catch {
      setMessage("Could not copy. Select the text instead.");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="secondary" onClick={copy}>
        {label}
      </Button>
      <span role="status" className="text-sm text-muted">
        {message}
      </span>
    </div>
  );
}
