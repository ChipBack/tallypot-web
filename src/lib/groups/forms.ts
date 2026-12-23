import { StrKey } from "@stellar/stellar-sdk";
import { addressProblem } from "../address";
import { contractExists } from "../contract-storage";
import { parseXlm } from "../money";
import type { NewCollection } from "./calls";
import { areMembers } from "./read";

/** Limits from the contract. */
export const MIN_OFFICERS = 3;
export const MAX_OFFICERS = 5;
export const MAX_NEW_MEMBERS = 20;
const MAX_TEXT_BYTES = 64;
const MAX_DAYS = 90;

/** Far more XLM than exists, and still safe to add up. */
const MAX_AMOUNT = 10n ** 18n;

const MINUTE = 60n;
const HOUR = 60n * MINUTE;
const DAY = 24n * HOUR;
const NOTICES = [MINUTE, HOUR, DAY, 3n * DAY, 7n * DAY, 14n * DAY];

/** What is wrong with a name or title, or undefined if nothing. */
export function textProblem(text: string, what: string): string | undefined {
  if (!text) return `Enter ${what}.`;
  // The contract counts bytes, and an emoji or accented letter takes several.
  return new TextEncoder().encode(text).length > MAX_TEXT_BYTES
    ? "That is too long. Use about 60 letters or fewer."
    : undefined;
}

/** What is wrong with a person's wallet address, or undefined if nothing. */
export async function personProblem(
  address: string,
): Promise<string | undefined> {
  const problem = addressProblem(address);
  if (problem) return problem;
  if (StrKey.isValidContract(address) && !(await contractExists(address))) {
    return "There is no wallet at that address yet. Check that it was copied in full.";
  }
  return undefined;
}

export interface NewGroup {
  name: string;
  officers: string[];
}

export interface GroupProblems {
  name?: string;
  officers?: (string | undefined)[];
}

/** Checks a new group. Its creator is always the first officer. */
export async function readGroup(
  form: FormData,
  creator: string,
): Promise<{ group: NewGroup } | { problems: GroupProblems }> {
  const name = String(form.get("name")).trim();
  const others = form.getAll("officer").map((value) => String(value).trim());
  const officers = [creator, ...others];
  const problems: GroupProblems = {
    name: textProblem(name, "a name for the group"),
    officers: await Promise.all(
      others.map((address, index) =>
        address && officers.indexOf(address) <= index
          ? "Each officer must be a different person."
          : personProblem(address),
      ),
    ),
  };
  return problems.name || problems.officers?.some(Boolean)
    ? { problems }
    : { group: { name, officers } };
}

/** Checks a list of people to add. Leaves out those who are already members. */
export async function readNewMembers(
  text: string,
  groupId: number,
): Promise<{ added: string[]; skipped: number } | { problem: string }> {
  const people = [...new Set(text.split(/[\s,;]+/).filter(Boolean))];
  if (people.length === 0) return { problem: "Enter at least one address." };
  if (people.length > MAX_NEW_MEMBERS) {
    return {
      problem: `That is ${people.length} addresses. Add up to ${MAX_NEW_MEMBERS} at a time.`,
    };
  }
  const problems = await Promise.all(people.map(personProblem));
  const wrong = problems.findIndex(Boolean);
  if (wrong >= 0) return { problem: `${people[wrong]}: ${problems[wrong]}` };

  const already = await areMembers(groupId, people);
  const added = people.filter((_, index) => !already[index]);
  return added.length === 0
    ? { problem: "Everyone on this list is already a member." }
    : { added, skipped: people.length - added.length };
}

export type CollectionProblems = Partial<Record<keyof NewCollection, string>>;

export function readCollection(
  form: FormData,
  now = Date.now(),
): { collection: NewCollection } | { problems: CollectionProblems } {
  const title = String(form.get("title")).trim();
  const amount = parseXlm(String(form.get("amount"))) ?? 0n;
  const target = parseXlm(String(form.get("target"))) ?? 0n;
  // Without a time zone, the browser reads this as the person's own time.
  const deadline = new Date(String(form.get("deadline"))).getTime();
  const problems: CollectionProblems = {
    title: textProblem(title, "a title"),
    amount: amountProblem(amount),
    target:
      amountProblem(target) ??
      (target < amount
        ? "The target cannot be less than what each member pays."
        : undefined),
    deadline: deadlineProblem(deadline, now),
  };
  return Object.values(problems).some(Boolean)
    ? { problems }
    : {
        collection: {
          title,
          amount,
          target,
          deadline: BigInt(Math.floor(deadline / 1000)),
          notice: BigInt(String(form.get("notice"))),
        },
      };
}

function amountProblem(amount: bigint): string | undefined {
  if (amount <= 0n) return "Enter an amount, such as 12.50.";
  return amount > MAX_AMOUNT ? "That amount is too large." : undefined;
}

function deadlineProblem(deadline: number, now: number): string | undefined {
  if (Number.isNaN(deadline)) return "Pick a date and time.";
  if (deadline <= now) return "Pick a time in the future.";
  return deadline > now + MAX_DAYS * Number(DAY) * 1000
    ? `Pick a time within the next ${MAX_DAYS} days.`
    : undefined;
}

/** The most a collection can raise if every member pays. */
export function mostRaised(amount: bigint, memberCount: number): bigint {
  return amount * BigInt(memberCount);
}

/** The waits before a payout to choose from, in seconds. */
export function noticeChoices(shortest: bigint): bigint[] {
  const allowed = NOTICES.filter((notice) => notice >= shortest);
  return allowed.includes(shortest) ? allowed : [shortest, ...allowed];
}

/** A day if the contract allows it, so members have time to react. */
export function usualNotice(choices: bigint[]): bigint {
  return choices.find((notice) => notice >= DAY) ?? choices.at(-1) ?? DAY;
}
