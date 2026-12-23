import { describe, expect, it } from "vitest";
import {
  deadlineChoices,
  readNewCollection,
  targetWarning,
  toFieldTime,
  waitChoices,
} from "./new-collection";

const DAY = 86_400;
const XLM = 10_000_000n;
// On a whole minute, because a date field has no seconds.
const NOW = 1_798_000_020;

function form(changes: Record<string, string> = {}): FormData {
  const data = new FormData();
  const values = {
    title: "Bus hire",
    amount: "12.5",
    target: "100",
    deadline: toFieldTime(NOW + DAY),
    notice: String(3 * DAY),
    ...changes,
  };
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
}

const problemsOf = (changes: Record<string, string>) => {
  const result = readNewCollection(form(changes), NOW);
  return "problems" in result ? result.problems : {};
};

describe("readNewCollection", () => {
  it("reads whole stroops and seconds", () => {
    expect(readNewCollection(form(), NOW)).toEqual({
      collection: {
        title: "Bus hire",
        amount: 125_000_000n,
        target: 100n * XLM,
        deadline: BigInt(NOW + DAY),
        notice: BigInt(3 * DAY),
      },
    });
  });

  it("limits the title by bytes", () => {
    expect(problemsOf({ title: "é".repeat(33) }).title).toMatch(/too long/);
    expect(problemsOf({ title: " " }).title).toMatch(/what the money is for/);
  });

  it("checks the amounts", () => {
    expect(problemsOf({ amount: "0" }).amount).toMatch(/Enter an amount/);
    expect(problemsOf({ target: "abc" }).target).toMatch(/Enter an amount/);
    expect(problemsOf({ target: "12.4999999" }).target).toMatch(/less than/);
    expect(problemsOf({ target: "12.5" }).target).toBeUndefined();
    expect(problemsOf({ target: "9".repeat(60) }).target).toMatch(/too large/);
  });

  it("needs a deadline within 90 days", () => {
    const deadline = (seconds: number) =>
      problemsOf({ deadline: toFieldTime(NOW + seconds) }).deadline;
    expect(deadline(60)).toMatch(/at least 2 minutes/);
    expect(deadline(120)).toBeUndefined();
    expect(deadline(90 * DAY)).toBeUndefined();
    expect(deadline(90 * DAY + 60)).toMatch(/within the next 90 days/);
    expect(problemsOf({ deadline: "" }).deadline).toMatch(/Pick a date/);
  });

  it("offers only deadlines it accepts", () => {
    const { min, max, initial } = deadlineChoices(NOW);
    for (const deadline of [min, max, initial]) {
      expect(problemsOf({ deadline })).toEqual({});
    }
  });
});

describe("targetWarning", () => {
  it("is quiet when the members can reach the target", () => {
    expect(targetWarning(5n, 15n, 3)).toBeUndefined();
  });

  it("says how many payments are needed", () => {
    expect(targetWarning(5n * XLM, 16n * XLM, 3)).toBe(
      "With 3 members, this can raise 15 XLM at most. Reaching the target takes 4 payments, so add more members before the deadline.",
    );
    expect(targetWarning(5n, 6n, 1)).toMatch(/With 1 member,/);
  });

  it("says when nobody can pay", () => {
    expect(targetWarning(5n, 5n, 0)).toMatch(/no members yet/);
  });
});

describe("waitChoices", () => {
  it("starts with 3 days", () => {
    expect(waitChoices(60)).toEqual({
      choices: [DAY, 3 * DAY, 7 * DAY, 60],
      initial: 3 * DAY,
    });
  });

  it("hides waits that are too short for the contract", () => {
    expect(waitChoices(61).choices).toEqual([DAY, 3 * DAY, 7 * DAY]);
    expect(waitChoices(4 * DAY)).toEqual({
      choices: [7 * DAY],
      initial: 7 * DAY,
    });
    expect(waitChoices(10 * DAY)).toEqual({
      choices: [10 * DAY],
      initial: 10 * DAY,
    });
  });
});
