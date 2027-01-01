import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../config", () => ({
  config: { backendUrl: "https://backend.example" },
}));

const { BadCodeError, fetchNames, joinGroup, NotKnownError, readNames } =
  await import("./backend");

const fetch = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();

beforeEach(() => {
  fetch.mockReset();
  vi.stubGlobal("fetch", fetch);
});

const refuse = (status: number, code?: string) =>
  fetch.mockResolvedValue(Response.json({ code }, { status }));

describe("fetchNames", () => {
  it("sends the code in a header and not in the address", async () => {
    fetch.mockResolvedValue(Response.json([{ address: "CADA", name: "Ada" }]));
    expect(await fetchNames(5, "secret")).toEqual(new Map([["CADA", "Ada"]]));
    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe("https://backend.example/groups/5/names");
    expect(init.headers).toEqual({ "X-Invite-Code": "secret" });
  });

  it("tells a code that does not work from a backend that is away", async () => {
    refuse(403, "BAD_CODE");
    await expect(fetchNames(5, "old")).rejects.toThrow(BadCodeError);
    for (const status of [404, 500, 502]) {
      refuse(status);
      const failure = await fetchNames(5, "code").catch((error) => error);
      expect(failure).not.toBeInstanceOf(BadCodeError);
      expect(failure.message).toContain("cannot reach our names service");
    }
  });
});

describe("readNames", () => {
  it("leaves out names that the rules do not allow", () => {
    const names = readNames([
      { address: "CADA", name: "Ada" },
      { address: "CBEN", name: "Ben\u202E" },
      { address: "CMAX", name: 7 },
      { name: "Nobody" },
    ]);
    expect([...names]).toEqual([["CADA", "Ada"]]);
  });

  it("refuses an answer that is not a list", () => {
    expect(() => readNames({ error: "x" })).toThrow();
  });
});

describe("joinGroup", () => {
  it("returns the name that was kept", async () => {
    fetch.mockResolvedValue(Response.json({ address: "CADA", name: "Ada" }));
    expect(await joinGroup(5, "code", "CADA", "Someone else")).toBe("Ada");
    expect(JSON.parse(String(fetch.mock.calls[0]![1].body))).toEqual({
      code: "code",
      address: "CADA",
      name: "Someone else",
    });
  });

  it.each([
    [403, "BAD_CODE", "This invite link does not work"],
    [400, "BAD_NAME", "We cannot use that name"],
    [409, "TOO_MANY_NAMES", "as many names as it can hold"],
    [401, "BAD_PROOF", "could not confirm that it is you"],
    [403, "NOT_OFFICER", "does not know you in this group yet"],
    [403, "NOT_IN_GROUP", "does not know you in this group yet"],
    [429, "RATE_LIMITED", "too many tries"],
  ])("explains %i %s", async (status, code, message) => {
    refuse(status, code);
    const failure = await joinGroup(5, "code", "CADA", "Ada").catch((e) => e);
    expect(failure.message).toContain(message);
    expect(failure instanceof NotKnownError).toBe(code.startsWith("NOT_"));
  });

  it("explains a lost connection", async () => {
    fetch.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(joinGroup(5, "code", "CADA", "Ada")).rejects.toThrow(
      "cannot reach our names service",
    );
  });
});
