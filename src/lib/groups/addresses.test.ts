import { Keypair } from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";
import {
  addressesToAdd,
  listProblem,
  markKnown,
  otherOfficerProblems,
  parseAddressList,
} from "./addresses";
import { NO_WALLET } from "./missing-wallets";

const people = Array.from({ length: 21 }, () => Keypair.random().publicKey());
const [ana, ben, mia] = people as [string, string, string];
const none = new Set<string>();
const statuses = (text: string) =>
  parseAddressList(text).map(({ status }) => status);

describe("parseAddressList", () => {
  it.each([" ", ",", ", ", "\n", "\r\n", "\t", ";", " ,\n\n"])(
    "splits at %j",
    (separator) => {
      expect(addressesToAdd(parseAddressList([ana, ben].join(separator)))).toEqual(
        [ana, ben],
      );
    },
  );

  it("ignores separators at the ends", () => {
    expect(statuses(`\n, ${ana},\n`)).toEqual(["new"]);
    expect(statuses(" \n ")).toEqual([]);
  });

  it("marks repeats after the first", () => {
    expect(statuses(`${ana} ${ben} ${ana}`)).toEqual(["new", "new", "repeated"]);
  });

  it("explains what is wrong with an entry", () => {
    const [short, secret] = parseAddressList(
      `${ana.slice(1)} ${Keypair.random().secret()}`,
    );
    expect(short).toMatchObject({ status: "invalid" });
    expect(short?.problem).toMatch(/not a full Stellar address/);
    expect(secret?.problem).toMatch(/secret key/);
  });
});

describe("markKnown", () => {
  it("leaves out people who are already in the group", () => {
    const list = markKnown(
      parseAddressList(`${ana} ${ben} ${ana} nonsense`),
      new Set([ana]),
      new Set(),
    );
    expect(list.map(({ status }) => status)).toEqual([
      "member",
      "new",
      "repeated",
      "invalid",
    ]);
    expect(addressesToAdd(list)).toEqual([ben]);
  });

  it("refuses an address that has no wallet", () => {
    const list = markKnown(
      parseAddressList(`${ana} ${ben}`),
      new Set(),
      new Set([ben]),
    );
    expect(list[1]).toMatchObject({ status: "invalid", problem: NO_WALLET });
    expect(listProblem(list)).toMatch(/One entry/);
  });
});

describe("listProblem", () => {
  it("needs an address", () => {
    expect(listProblem([])).toMatch(/at least one/);
  });

  it("needs every entry to be right", () => {
    expect(listProblem(parseAddressList(`${ana} x`))).toMatch(/One entry/);
    expect(listProblem(parseAddressList(`${ana} x y`))).toMatch(/2 entries/);
  });

  it("allows 20 people, not counting repeats and members", () => {
    const twenty = people.slice(0, 20).join(" ");
    expect(listProblem(parseAddressList(twenty))).toBeUndefined();
    expect(listProblem(parseAddressList(`${twenty} ${ana}`))).toBeUndefined();

    const tooMany = parseAddressList(people.join(" "));
    expect(listProblem(tooMany)).toMatch(/This list has 21/);
    expect(listProblem(markKnown(tooMany, new Set([ana]), new Set()))).toBeUndefined();
  });
});

describe("otherOfficerProblems", () => {
  it("accepts two to four other officers", () => {
    expect(otherOfficerProblems(ana, [ben, mia, "", ""], none)).toEqual(
      Array(4).fill(undefined),
    );
    expect(
      otherOfficerProblems(ana, people.slice(1, 5), none).filter(Boolean),
    ).toEqual([]);
  });

  it("needs the first two", () => {
    expect(otherOfficerProblems(ana, [ben, "", mia, ""], none)).toEqual([
      undefined,
      "Enter an address.",
      undefined,
      undefined,
    ]);
  });

  it("refuses the creator, repeats and bad addresses", () => {
    const [own, first, repeated, bad] = otherOfficerProblems(
      ana,
      [ana, ben, ben, "GABC"],
      none,
    );
    expect(own).toMatch(/your own address/);
    expect(first).toBeUndefined();
    expect(repeated).toMatch(/already in the list/);
    expect(bad).toMatch(/not a full Stellar address/);
  });

  it("refuses an officer whose wallet does not exist", () => {
    expect(otherOfficerProblems(ana, [ben, mia], new Set([mia]))).toEqual([
      undefined,
      NO_WALLET,
    ]);
  });
});
