import { beforeEach, expect, it, vi } from "vitest";
import { BadCodeError, fetchNames } from "./backend";
import { savedCodes, savedGroups } from "./invite";
import { loadKnownNames } from "./known";

vi.mock("./invite");
vi.mock("./backend", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fetchNames: vi.fn(),
}));

/** What each code opens. Any other code does not work. */
let names: Record<string, [string, string][]>;

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(savedGroups).mockReturnValue([3, 12]);
  vi.mocked(savedCodes).mockImplementation((id) => [`new${id}`, `old${id}`]);
  vi.mocked(fetchNames).mockImplementation(async (_, code) => {
    if (!names[code]) throw new BadCodeError("replaced");
    return new Map(names[code]);
  });
});

it("always takes the name from the group with the lowest number", async () => {
  names = {
    new3: [["CADA", "Ada"]],
    new12: [
      ["CADA", "Mum"],
      ["CBEN", "Ben"],
    ],
  };
  expect(await loadKnownNames()).toEqual(
    new Map([
      ["CADA", "Ada"],
      ["CBEN", "Ben"],
    ]),
  );
  expect(fetchNames).toHaveBeenCalledTimes(2);
});

it("tries the code before one that does not work", async () => {
  names = { old3: [["CADA", "Ada"]] };
  expect(await loadKnownNames()).toEqual(new Map([["CADA", "Ada"]]));
});

it("leaves out a group that does not answer", async () => {
  vi.mocked(fetchNames)
    .mockRejectedValueOnce(new Error("away"))
    .mockResolvedValueOnce(new Map([["CBEN", "Ben"]]));
  expect(await loadKnownNames()).toEqual(new Map([["CBEN", "Ben"]]));
});

it("asks for nothing without a code", async () => {
  vi.mocked(savedGroups).mockReturnValue([]);
  expect((await loadKnownNames()).size).toBe(0);
  expect(fetchNames).not.toHaveBeenCalled();
});
