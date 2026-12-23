const UNITS = [
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
  ["second", 1],
] as const;

/** A length of time in its two largest units, such as "1 day 6 hours". */
export function formatDuration(seconds: number): string {
  const parts: string[] = [];
  let rest = Math.max(0, Math.floor(seconds));
  for (const [unit, size] of UNITS) {
    const count = Math.floor(rest / size);
    rest %= size;
    if (count > 0) parts.push(`${count} ${unit}${count === 1 ? "" : "s"}`);
  }
  return parts.slice(0, 2).join(" ") || "0 seconds";
}

/** Time left on a clock, such as "0:42" or "1:05:09". */
export function formatCountdown(seconds: number): string {
  const left = Math.max(0, Math.floor(seconds));
  if (left >= 86_400) return formatDuration(left);
  const hours = Math.floor(left / 3_600);
  const minutes = Math.floor(left / 60) % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(left % 60)}`
    : `${minutes}:${pad(left % 60)}`;
}

/** Shows a time from the contract in the reader's own time zone. */
export function formatDate(
  seconds: bigint,
  options: Intl.DateTimeFormatOptions = {
    dateStyle: "medium",
    timeStyle: "short",
  },
): string {
  return new Intl.DateTimeFormat(undefined, options).format(
    new Date(Number(seconds) * 1000),
  );
}
