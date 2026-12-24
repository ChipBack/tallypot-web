import { runInNewContext } from "node:vm";
import { expect, test } from "vitest";
import { SPLASH_GATE } from "./gate";

/** Opens pages one after the other in one session. Says which got a splash. */
function open(paths: string[], { calm = false, storage = true } = {}) {
  const saved = new Map<string, string>();
  return paths.map((pathname) => {
    const dataset: { splash?: string } = {};
    runInNewContext(SPLASH_GATE, {
      location: { pathname },
      matchMedia: () => ({ matches: calm }),
      document: { documentElement: { dataset } },
      sessionStorage: {
        getItem(key: string) {
          if (!storage) throw new Error("Blocked");
          return saved.get(key) ?? null;
        },
        setItem: (key: string, value: string) => saved.set(key, value),
      },
    });
    return dataset.splash !== undefined;
  });
}

test("shows once when the app opens", () => {
  expect(open(["/", "/", "/groups", "/"])).toEqual([true, false, false, false]);
});

test("never delays somebody who follows a link", () => {
  expect(open(["/collections/7", "/"])).toEqual([false, false]);
  expect(open(["/groups/3"])).toEqual([false]);
});

test("stays away for reduced motion, and when storage is blocked", () => {
  expect(open(["/"], { calm: true })).toEqual([false]);
  expect(open(["/"], { storage: false })).toEqual([false]);
});
