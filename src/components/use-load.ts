import { useCallback, useEffect, useState } from "react";
import { describeError } from "@/lib/errors";

/**
 * Loads data when the component appears. `load` must keep its identity between
 * renders. If a reload fails, the last data stays next to the error.
 */
export function useLoad<T>(load: () => Promise<T>) {
  const [state, setState] = useState<{ data?: T; error?: string }>({});

  const reload = useCallback(
    () =>
      load().then(
        (data) => setState({ data }),
        (cause: unknown) =>
          setState(({ data }) => ({ data, error: describeError(cause) })),
      ),
    [load],
  );

  useEffect(() => {
    void reload();
  }, [reload]);

  return { ...state, reload };
}
