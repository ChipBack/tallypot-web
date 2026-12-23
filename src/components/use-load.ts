import { useCallback, useEffect, useRef, useState } from "react";
import { describeError } from "@/lib/errors";

/**
 * Loads data when the component appears, and again when `load` changes, so
 * `load` must keep its identity between renders. Until new data arrives, or if
 * it cannot be loaded, the last data stays.
 */
export function useLoad<T>(load: () => Promise<T>) {
  const [state, setState] = useState<{ data?: T; error?: string }>({});
  const newest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++newest.current;
    const next = await load().then(
      (data) => ({ data }),
      (cause: unknown) => ({ error: describeError(cause) }),
    );
    // A slow answer must not replace the answer to a later question.
    if (request === newest.current) {
      setState(({ data }) => ({ data, ...next }));
    }
  }, [load]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { ...state, reload };
}
