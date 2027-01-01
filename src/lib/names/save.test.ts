import { beforeEach, expect, it, vi } from "vitest";
import { joinGroup } from "./backend";
import { getInvite } from "./officer";
import { saveName } from "./save";

vi.mock("./backend");
vi.mock("./officer");

/** Saves as the page does: it keeps the code for the next try. */
let code: string | undefined;
const save = () =>
  saveName({
    groupId: 5,
    code,
    address: "CADA",
    name: "Ada",
    onCode: (next) => (code = next),
  });

beforeEach(() => {
  vi.resetAllMocks();
  code = undefined;
  vi.mocked(getInvite).mockResolvedValue("abc");
  vi.mocked(joinGroup).mockResolvedValue("Ada");
});

it("gets the code with the passkey, then saves the name", async () => {
  expect(await save()).toBe("Ada");
  expect(getInvite).toHaveBeenCalledExactlyOnceWith(5, "CADA");
  expect(joinGroup).toHaveBeenCalledExactlyOnceWith(5, "abc", "CADA", "Ada");
});

it("does not ask for the passkey again when only saving failed", async () => {
  vi.mocked(joinGroup).mockRejectedValueOnce(new Error("away"));
  await expect(save()).rejects.toThrow("away");
  expect(code).toBe("abc");
  expect(await save()).toBe("Ada");
  expect(getInvite).toHaveBeenCalledOnce();
});

it("saves nothing without the passkey", async () => {
  vi.mocked(getInvite).mockRejectedValue(new Error("cancelled"));
  await expect(save()).rejects.toThrow("cancelled");
  expect(code).toBeUndefined();
  expect(joinGroup).not.toHaveBeenCalled();
});

it("needs no passkey with a code from an invite link", async () => {
  code = "link";
  await save();
  expect(getInvite).not.toHaveBeenCalled();
});
