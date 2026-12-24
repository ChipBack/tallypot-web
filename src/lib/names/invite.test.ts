import { beforeEach, describe, expect, it, vi } from "vitest";

let invite: typeof import("./invite");
let store: Map<string, string>;

beforeEach(async () => {
  store = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  });
  vi.resetModules();
  invite = await import("./invite");
});

describe("the link", () => {
  it("carries the code after the #, which no server gets", () => {
    const link = invite.inviteLink("https://chipback.example", 5, "a-B_9");
    expect(link).toBe("https://chipback.example/groups/5#invite=a-B_9");
    expect(new URL(link).pathname).toBe("/groups/5");
    expect(invite.readInvite(new URL(link).hash)).toEqual({ code: "a-B_9" });
  });

  it("works without a code", () => {
    const link = invite.inviteLink("https://chipback.example", 5, undefined);
    expect(link).toBe("https://chipback.example/groups/5");
    expect(invite.readInvite("")).toBeUndefined();
    expect(invite.readInvite("#members")).toBeUndefined();
  });

  it("ignores what a chat app adds to the end", () => {
    expect(invite.readInvite("#invite=abc).")).toEqual({ code: "abc" });
  });

  it.each(["#invite=", "#invite=%20abc", "#invite=<b>"])(
    "finds no code in the damaged %s",
    (hash) => expect(invite.readInvite(hash)).toEqual({ code: undefined }),
  );
});

describe("saved codes", () => {
  it("keeps the newest first, by group", () => {
    invite.rememberCode(0, "old");
    invite.rememberCode(0, "new");
    invite.rememberCode(0, "old");
    invite.rememberCode(7, "other");
    expect(invite.savedCodes(0)).toEqual(["old", "new"]);
    expect(invite.savedCodes(7)).toEqual(["other"]);
    expect(invite.savedCodes(8)).toEqual([]);
  });

  it("goes back to the code before one that does not work", () => {
    invite.rememberCode(5, "works");
    invite.rememberCode(5, "wrong");
    invite.forgetCode(5, "wrong");
    expect(invite.savedCodes(5)).toEqual(["works"]);
  });

  it("does not grow without end", () => {
    for (const code of ["a", "b", "c", "d"]) invite.rememberCode(5, code);
    expect(invite.savedCodes(5)).toEqual(["d", "c", "b"]);
  });

  it.each(["{oops", "null", "7", '{"5":"text"}', '{"5":[1]}'])(
    "survives the damaged %s",
    (value) => {
      invite.rememberCode(5, "code");
      for (const key of store.keys()) store.set(key, value);
      expect(invite.savedCodes(5)).toEqual([]);
      invite.rememberCode(5, "code");
      expect(invite.savedCodes(5)).toEqual(["code"]);
    },
  );

  it("keeps codes until the page closes when the browser blocks storage", () => {
    vi.stubGlobal("localStorage", undefined);
    invite.rememberCode(5, "code");
    invite.rememberCode(6, "other");
    invite.forgetCode(6, "other");
    expect(invite.savedCodes(5)).toEqual(["code"]);
    expect(invite.savedCodes(6)).toEqual([]);
  });
});
