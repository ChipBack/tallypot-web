import { formatXlm } from "@/lib/money";

/** The most important amount on a page. Its decimals step back a little. */
export function BigAmount({
  stroops,
  className = "",
}: {
  stroops: bigint;
  className?: string;
}) {
  const [whole, decimals] = formatXlm(stroops).split(".");
  return (
    <span
      className={`font-semibold tracking-tight whitespace-nowrap tabular-nums ${className}`}
    >
      <span>{whole}</span>
      {decimals && <span className="text-faint">.{decimals}</span>}{" "}
      <span className="text-[max(0.4em,0.875rem)] font-normal tracking-normal text-muted">
        XLM
      </span>
    </span>
  );
}
