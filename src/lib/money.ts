/** Amounts are whole stroops held as bigint. 10,000,000 stroops are 1 XLM. */
const DECIMALS = 7;
const STROOPS_PER_XLM = 10n ** BigInt(DECIMALS);

/** Formats stroops exactly, such as "1,250", "12.50" or "0.0000001". */
export function formatXlm(stroops: bigint): string {
  const sign = stroops < 0n ? "-" : "";
  const amount = stroops < 0n ? -stroops : stroops;
  const whole = (amount / STROOPS_PER_XLM)
    .toString()
    .replace(/\B(?=(\d{3})+$)/g, ",");
  const fraction = (amount % STROOPS_PER_XLM)
    .toString()
    .padStart(DECIMALS, "0")
    .replace(/0+$/, "");
  return fraction
    ? `${sign}${whole}.${fraction.padEnd(2, "0")}`
    : `${sign}${whole}`;
}

/** Reads an XLM amount someone typed. Returns undefined if it is not valid. */
export function parseXlm(text: string): bigint | undefined {
  const match = /^(\d+)(?:\.(\d{1,7}))?$/.exec(text.trim());
  if (!match) return undefined;
  const [, whole = "", fraction = ""] = match;
  return BigInt(whole + fraction.padEnd(DECIMALS, "0"));
}

/** Checks an amount someone typed against the most that they can use. */
export function readAmount(
  text: string,
  available: bigint,
): { amount: bigint } | { problem: string } {
  const amount = parseXlm(text);
  if (!amount) return { problem: "Enter an amount, such as 12.50." };
  if (amount > available) {
    return { problem: `Only ${formatXlm(available)} XLM is available.` };
  }
  return { amount };
}
