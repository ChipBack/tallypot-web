import { describe, expect, it, vi } from "vitest";
import { recentGroups, rememberGroup } from "./recent";

function memoryStore(value: string | null = null) {
  return {
    getItem: () => value,
    setItem: (_key: string, next: string) => {
      value = next;
    },
  };
}

describe("recentGroups", () => {
  it("keeps the newest first, once each", () => {
    const store = memoryStore();
    for (const id of [0, 4, 7, 4]) rememberGroup(id, store);
    expect(recentGroups(store)).toEqual([4, 7, 0]);
  });

  it("keeps the last 50", () => {
    const store = memoryStore();
    for (let id = 0; id < 60; id += 1) rememberGroup(id, store);
    expect(recentGroups(store)).toHaveLength(50);
    expect(recentGroups(store)[0]).toBe(59);
  });

  it("survives a damaged or blocked store", () => {
    expect(recentGroups(memoryStore("{oops"))).toEqual([]);
    expect(recentGroups(memoryStore('{"a":1}'))).toEqual([]);
    const blocked = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(recentGroups(blocked)).toEqual([]);
    expect(() => rememberGroup(1, blocked)).not.toThrow();
  });

  it("survives a browser that does not even let us look at the store", () => {
    vi.stubGlobal("window", {
      get localStorage() {
        throw new DOMException("Blocked", "SecurityError");
      },
    });
    expect(recentGroups()).toEqual([]);
    expect(() => rememberGroup(1)).not.toThrow();
    vi.unstubAllGlobals();
  });
});
