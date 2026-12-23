import { useEffect } from "react";

/** Reloads quietly, one at a time, while the person is looking at the page. */
export function useRefresh(
  reload: () => Promise<void>,
  intervalMs: number,
): void {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;

    async function refresh() {
      clearTimeout(timer);
      if (!document.hidden) await reload();
      if (!stopped) timer = setTimeout(refresh, intervalMs);
    }
    timer = setTimeout(refresh, intervalMs);

    const onVisible = () => {
      if (!document.hidden) void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [reload, intervalMs]);
}
