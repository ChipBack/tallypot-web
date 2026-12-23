import { useState } from "react";
import { describeError } from "@/lib/errors";

/** Runs one user action at a time and keeps its error message for display. */
export function useAction() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  async function run(action: () => Promise<void>) {
    setPending(true);
    setError(undefined);
    try {
      await action();
    } catch (cause) {
      setError(describeError(cause));
    } finally {
      setPending(false);
    }
  }

  return { pending, error, run };
}
