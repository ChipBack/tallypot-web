import { formatXlm } from "@/lib/money";

export function Amount({
  stroops,
  className = "",
}: {
  stroops: bigint;
  className?: string;
}) {
  return (
    <span className={`whitespace-nowrap tabular-nums ${className}`}>
      {formatXlm(stroops)}{" "}
      <span className="text-[max(0.6em,0.875rem)] font-medium">XLM</span>
    </span>
  );
}
