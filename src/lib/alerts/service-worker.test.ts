import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const ORIGIN = "https://chipback.example";
const source = readFileSync("public/sw.js", "utf8");

/** Runs public/sw.js as a browser would, with these tabs open. */
function startWorker(tabs: string[] = []) {
  const handlers: Record<string, (event: unknown) => void> = {};
  const showNotification = vi.fn(async () => {});
  const openWindow = vi.fn(async () => {});
  const focused: string[] = [];
  runInNewContext(source, {
    URL,
    self: {
      addEventListener: (name: string, handler: (event: unknown) => void) => {
        handlers[name] = handler;
      },
      location: new URL("/sw.js", ORIGIN),
      registration: { showNotification },
      clients: {
        openWindow,
        matchAll: async () =>
          tabs.map((url) => ({ url, focus: async () => focused.push(url) })),
      },
    },
  });

  async function send(name: string, event: object) {
    let work: Promise<unknown> | undefined;
    handlers[name]?.({ ...event, waitUntil: (p: Promise<unknown>) => (work = p) });
    await work;
  }
  return {
    showNotification,
    openWindow,
    focused,
    push: (data: unknown) => send("push", { data }),
    tap: async (url: unknown) => {
      const close = vi.fn();
      await send("notificationclick", { notification: { close, data: { url } } });
      expect(close).toHaveBeenCalled();
    },
  };
}

const json = (value: unknown) => ({
  json: () => JSON.parse(typeof value === "string" ? value : JSON.stringify(value)),
});

describe("a push", () => {
  it("shows what the backend wrote", async () => {
    const worker = startWorker();
    await worker.push(
      json({
        title: "Payout approved",
        body: "Two officers approved 600 XLM",
        tag: "payout-7-approved",
        url: "/collections/3?payout=7",
        payoutId: 7,
      }),
    );
    expect(worker.showNotification).toHaveBeenCalledWith(
      "Payout approved",
      expect.objectContaining({
        body: "Two officers approved 600 XLM",
        tag: "payout-7-approved",
        data: { url: "/collections/3?payout=7" },
      }),
    );
  });

  it.each([null, json("{oops"), json("null"), json({})])(
    "shows something even if it cannot be read (%#)",
    async (data) => {
      const worker = startWorker();
      await worker.push(data);
      expect(worker.showNotification).toHaveBeenCalledWith(
        "ChipBack",
        expect.objectContaining({ body: expect.stringContaining("payout") }),
      );
    },
  );
});

describe("a tap", () => {
  it("goes to the tab that already shows the collection", async () => {
    const worker = startWorker([`${ORIGIN}/groups`, `${ORIGIN}/collections/3`]);
    await worker.tap("/collections/3?payout=7");
    expect(worker.focused).toEqual([`${ORIGIN}/collections/3`]);
    expect(worker.openWindow).not.toHaveBeenCalled();
  });

  it("opens the collection if no tab shows it", async () => {
    const worker = startWorker([`${ORIGIN}/collections/33`]);
    await worker.tap("/collections/3?payout=7");
    expect(worker.openWindow).toHaveBeenCalledWith(
      `${ORIGIN}/collections/3?payout=7`,
    );
  });

  it.each([
    "https://evil.example/collections/3",
    "//evil.example",
    "\\\\evil.example",
    "javascript:alert(1)",
    "http://[",
    undefined,
    7,
  ])("never leaves our site (%s)", async (url) => {
    const worker = startWorker();
    await worker.tap(url);
    expect(worker.openWindow).toHaveBeenCalledWith(`${ORIGIN}/`);
  });
});
