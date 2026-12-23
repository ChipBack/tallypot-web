import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchWalletGroups } from "./wallet-groups";

const URL = "https://backend.example";

/** Answers each path with a status code and a body. */
function backend(answers: Record<string, [number, unknown]>) {
  vi.stubGlobal("fetch", async (url: string) => {
    const [status, body] = answers[url.slice(URL.length)] ?? [404, {}];
    return Response.json(body, { status });
  });
}
const GROUPS = "/wallets/GANA/groups";
const upToDate: [number, unknown] = [200, { syncedAt: "x", secondsBehind: 4 }];

afterEach(() => vi.unstubAllGlobals());

describe("fetchWalletGroups", () => {
  it("lists each group once", async () => {
    backend({
      [GROUPS]: [
        200,
        [
          { groupId: 3, role: "officer" },
          { groupId: 3, role: "member" },
          { groupId: 0, role: "member" },
        ],
      ],
      "/status": upToDate,
    });
    expect(await fetchWalletGroups("GANA", URL)).toEqual({
      ids: [3, 0],
      state: "current",
    });
  });

  it("tells an empty list from one that could not be loaded", async () => {
    backend({ [GROUPS]: [200, []], "/status": upToDate });
    expect((await fetchWalletGroups("GANA", URL)).state).toBe("current");

    const unavailable = { ids: [], state: "unavailable" };
    backend({ [GROUPS]: [503, {}], "/status": upToDate });
    expect(await fetchWalletGroups("GANA", URL)).toEqual(unavailable);
    backend({ [GROUPS]: [200, { error: "x" }], "/status": upToDate });
    expect(await fetchWalletGroups("GANA", URL)).toEqual(unavailable);
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
    expect(await fetchWalletGroups("GANA", URL)).toEqual(unavailable);
  });

  it("does not ask when there is no backend", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect((await fetchWalletGroups("GANA", "")).state).toBe("unavailable");
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([null, 61])("is behind after %s seconds", async (secondsBehind) => {
    backend({ [GROUPS]: [200, []], "/status": [200, { secondsBehind }] });
    expect((await fetchWalletGroups("GANA", URL)).state).toBe("behind");
  });
});
