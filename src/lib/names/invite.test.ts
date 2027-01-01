import { beforeEach, describe, expect, it, vi } from "vitest";
import { inviteMessage } from "../groups/invite";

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

describe("text that somebody pastes", () => {
  it("can be a group number", () => {
    expect(invite.readGroupText(" 12 ")).toEqual({ id: 12 });
  });

  it("can be a link, with or without a code", () => {
    const link = "https://chipback.example/groups/12";
    expect(invite.readGroupText(link)).toEqual({ id: 12 });
    expect(invite.readGroupText(`${link}#invite=a-B_9`)).toEqual({
      id: 12,
      code: "a-B_9",
    });
  });

  it("can be the whole message, even on one line", () => {
    const link = invite.inviteLink("https://chipback.example", 12, "a-B_9");
    const message = inviteMessage("Room 5 trip", link, true);
    const found = { id: 12, code: "a-B_9" };
    expect(invite.readGroupText(message)).toEqual(found);
    // A field with one line removes the line breaks.
    expect(invite.readGroupText(message.replaceAll("\n", " "))).toEqual(found);
  });

  it.each(["", "Choir", "-1", "https://chipback.example/collections/3"])(
    "finds no group in %j",
    (text) => expect(invite.readGroupText(text)).toBeUndefined(),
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

  it("lists the groups that have one, lowest number first", () => {
    for (const id of [12, 7, 3]) invite.rememberCode(id, "code");
    invite.forgetCode(7, "code");
    expect(invite.savedGroups()).toEqual([3, 12]);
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
