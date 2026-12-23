import { formatXlm, parseXlm } from "../money";
import { textProblem } from "../text";

const DAY = 86_400;
const MAX_OPEN_SECONDS = 90 * DAY;
/** Time to read the summary and sign before the deadline passes. */
const MIN_OPEN_SECONDS = 120;
/** More than all the XLM there is. The contract cannot store any number. */
const MAX_STROOPS = 10n ** 18n;

const WAITS = [DAY, 3 * DAY, 7 * DAY];
const DEFAULT_WAIT = 3 * DAY;
/** Shows a payout from start to end in a demo. Too short for real money. */
export const DEMO_WAIT = 60;

export interface NewCollection {
  title: string;
  amount: bigint;
  target: bigint;
  /** In seconds, like every time in the contract. */
  deadline: bigint;
  notice: bigint;
}

export type CollectionProblems = Partial<Record<keyof NewCollection, string>>;

/** How long payouts may wait, in seconds, and which choice to start with. */
export function waitChoices(shortest: number): {
  choices: number[];
  initial: number;
} {
  const choices = [...WAITS, DEMO_WAIT].filter((wait) => wait >= shortest);
  if (choices.length === 0) choices.push(shortest);
  return {
    choices,
    initial: choices.includes(DEFAULT_WAIT) ? DEFAULT_WAIT : choices[0]!,
  };
}

/** Checks a new collection as typed into a form. `now` is in seconds. */
export function readNewCollection(
  form: FormData,
  now: number,
): { collection: NewCollection } | { problems: CollectionProblems } {
  const text = (name: keyof NewCollection) =>
    String(form.get(name) ?? "").trim();
  const title = text("title");
  const amount = parseXlm(text("amount"));
  const target = parseXlm(text("target"));
  // Without a time zone in the text, this is the person's own.
  const deadline = Math.floor(new Date(text("deadline")).getTime() / 1000);

  const problems: CollectionProblems = {
    title: textProblem(title, "Say what the money is for."),
    amount: amountProblem(amount),
    target:
      amountProblem(target) ??
      (amount && target! < amount
        ? "The target cannot be less than what each member pays."
        : undefined),
    deadline: deadlineProblem(deadline, now),
  };
  if (Object.values(problems).some(Boolean)) return { problems };
  return {
    collection: {
      title,
      amount: amount!,
      target: target!,
      deadline: BigInt(deadline),
      notice: BigInt(text("notice")),
    },
  };
}

function amountProblem(amount: bigint | undefined): string | undefined {
  if (!amount) return "Enter an amount, such as 12.50.";
  return amount > MAX_STROOPS ? "That amount is too large." : undefined;
}

function deadlineProblem(deadline: number, now: number): string | undefined {
  if (Number.isNaN(deadline)) return "Pick a date and time.";
  if (deadline < now + MIN_OPEN_SECONDS) {
    return "Pick a time at least 2 minutes from now.";
  }
  if (deadline > now + MAX_OPEN_SECONDS) {
    return "Pick a day within the next 90 days.";
  }
  return undefined;
}

/** Why the target is out of reach if nobody else joins, or undefined. */
export function targetWarning(
  amount: bigint,
  target: bigint,
  memberCount: number,
): string | undefined {
  const most = amount * BigInt(memberCount);
  if (target <= most) return undefined;
  if (memberCount === 0) {
    return "This group has no members yet, so nobody can pay. Add members before the deadline.";
  }
  const needed = (target + amount - 1n) / amount;
  return `With ${memberCount} ${memberCount === 1 ? "member" : "members"}, this can raise ${formatXlm(most)} XLM at most. Reaching the target takes ${needed} payments, so add more members before the deadline.`;
}

/** A time in the form that a date and time field needs, in local time. */
export function toFieldTime(seconds: number): string {
  const date = new Date(seconds * 1000);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** The first and last time to offer, and a week from now to start with. */
export function deadlineChoices(now: number) {
  return {
    min: toFieldTime(now + MIN_OPEN_SECONDS),
    max: toFieldTime(now + MAX_OPEN_SECONDS),
    initial: toFieldTime(now + 7 * DAY),
  };
}
