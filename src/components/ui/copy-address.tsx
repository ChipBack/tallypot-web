"use client";

import { useState } from "react";
import { Button } from "./button";

export function CopyAddress({ address }: { address: string }) {
  const [message, setMessage] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(address);
      setMessage("Copied");
    } catch {
      setMessage("Could not copy. Select the address instead.");
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-sm break-all text-muted">{address}</p>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={copy}>
          Copy address
        </Button>
        <span role="status" className="text-sm text-muted">
          {message}
        </span>
      </div>
    </div>
  );
}
