import { runInNewContext } from "node:vm";
import { expect, test } from "vitest";
import { SPLASH_GATE } from "./gate";

/** Opens a page. Says whether it got a splash. */
function open(pathname: string, { calm = false } = {}) {
  const dataset: { splash?: string } = {};
  runInNewContext(SPLASH_GATE, {
    location: { pathname },
    matchMedia: () => ({ matches: calm }),
    document: {
      documentElement: { dataset },
      head: { append: () => {} },
      createElement: () => ({}),
    },
  });
  return dataset.splash !== undefined;
}

test("shows when the app opens", () => {
  expect(open("/")).toBe(true);
});

test("never delays somebody who follows a link", () => {
  expect(open("/collections/7")).toBe(false);
  expect(open("/groups/3")).toBe(false);
});

test("stays away for people who prefer less motion", () => {
  expect(open("/", { calm: true })).toBe(false);
});
