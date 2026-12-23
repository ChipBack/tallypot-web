import { Keypair, StrKey } from "@stellar/stellar-sdk";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { contractExists } from "../contract-storage";
import {
  mostRaised,
  noticeChoices,
  readCollection,
  readGroup,
  readNewMembers,
  usualNotice,
} from "./forms";
import { areMembers } from "./read";

vi.mock("../contract-storage");
vi.mock("./read");

const person = () => Keypair.random().publicKey();
const wallet = (byte: number) =>
  StrKey.encodeContract(new Uint8Array(32).fill(byte));
const [ME, BEN, CAT] = [wallet(1), wallet(2), person()];

beforeEach(() => {
  vi.mocked(contractExists).mockResolvedValue(true);
  vi.mocked(areMembers).mockImplementation((_, people) =>
    Promise.resolve(people.map(() => false)),
  );
});

function form(values: Record<string, string | string[]>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) {
    for (const item of [value].flat()) data.append(name, item);
  }
  return data;
}

describe("readGroup", () => {
  const read = (name: string, officer: string[]) =>
    readGroup(form({ name, officer }), ME);

  it("puts the creator first and trims what was typed", async () => {
    expect(await read(" Hall fund ", [` ${BEN} `, CAT])).toEqual({
      group: { name: "Hall fund", officers: [ME, BEN, CAT] },
    });
  });

  it("counts bytes in the name, like the contract does", async () => {
    expect(await read("é".repeat(32), [BEN, CAT])).toHaveProperty("group");
    expect(await read("é".repeat(33), [BEN, CAT])).toMatchObject({
      problems: { name: expect.stringContaining("too long") as string },
    });
  });

  it("points at each officer who is wrong", async () => {
    const result = await read("Hall", [ME, BEN, BEN, "nope", ""]);
    expect(result).toEqual({
      problems: {
        name: undefined,
        officers: [
          expect.stringContaining("different person"),
          undefined,
          expect.stringContaining("different person"),
          expect.stringContaining("not a full Stellar address"),
          expect.stringContaining("Enter an address"),
        ],
      },
    });
  });

  it("refuses a wallet that does not exist, which could lock the group", async () => {
    vi.mocked(contractExists).mockResolvedValue(false);
    expect(await read("Hall", [BEN, CAT])).toMatchObject({
      problems: {
        officers: [expect.stringContaining("no wallet") as string, undefined],
      },
    });
  });
});

describe("readNewMembers", () => {
  it("reads any separators, and drops repeats and existing members", async () => {
    vi.mocked(areMembers).mockResolvedValue([true, false]);
    expect(await readNewMembers(`${ME},\n${BEN}  ${ME};`, 0)).toEqual({
      added: [BEN],
      skipped: 1,
    });
  });

  it("takes 20 people but not 21", async () => {
    const people = Array.from({ length: 21 }, person);
    expect(await readNewMembers(people.slice(1).join("\n"), 0)).toMatchObject({
      skipped: 0,
    });
    expect(await readNewMembers(people.join("\n"), 0)).toMatchObject({
      problem: expect.stringContaining("21 addresses") as string,
    });
  });

  it("says which address is wrong, and when there is nobody to add", async () => {
    expect(await readNewMembers(`${BEN}\nGABC`, 0)).toMatchObject({
      problem: expect.stringMatching(/^GABC: /) as string,
    });
    expect(await readNewMembers("  ", 0)).toHaveProperty("problem");
    vi.mocked(areMembers).mockResolvedValue([true]);
    expect(await readNewMembers(BEN, 0)).toHaveProperty("problem");
  });
});

describe("readCollection", () => {
  const NOW = new Date("2026-12-23T12:00").getTime();
  const read = (values: Record<string, string> = {}) =>
    readCollection(
      form({
        title: "Hall",
        amount: "2.5",
        target: "50",
        deadline: "2026-12-24T12:00",
        notice: "60",
        ...values,
      }),
      NOW,
    );

  it("reads amounts in stroops and times in seconds", () => {
    expect(read()).toEqual({
      collection: {
        title: "Hall",
        amount: 25_000_000n,
        target: 500_000_000n,
        deadline: BigInt(NOW / 1000 + 86_400),
        notice: 60n,
      },
    });
  });

  it.each([
    ["title", ""],
    ["amount", "0"],
    ["amount", "abc"],
    ["amount", "9".repeat(60)],
    ["target", "2.4"],
    ["deadline", ""],
    ["deadline", "2026-12-23T11:59"],
    ["deadline", "2027-06-01T12:00"],
  ])("refuses the %s %j", (field, value) => {
    const result = read({ [field]: value });
    expect("problems" in result && result.problems).toHaveProperty(
      field,
      expect.any(String),
    );
  });

  it("works out what a group can raise", () => {
    expect(mostRaised(25_000_000n, 3)).toBe(75_000_000n);
    expect(mostRaised(25_000_000n, 0)).toBe(0n);
  });
});

describe("the wait before a payout", () => {
  const HOUR = 3_600n;
  const DAY = 24n * HOUR;

  it("offers only waits the contract allows, and prefers a day", () => {
    const choices = noticeChoices(60n);
    expect(choices).toEqual([60n, HOUR, DAY, 3n * DAY, 7n * DAY, 14n * DAY]);
    expect(usualNotice(choices)).toBe(DAY);
  });

  it("offers the shortest wait even if it is an unusual one", () => {
    const choices = noticeChoices(2n * DAY);
    expect(choices).toEqual([2n * DAY, 3n * DAY, 7n * DAY, 14n * DAY]);
    expect(usualNotice(choices)).toBe(2n * DAY);
  });
});
