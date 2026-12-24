import { chipRing } from "@/lib/chip-ring";
import { isOver } from "@/lib/closed/rules";
import type { CollectionDetails } from "@/lib/collections";
import { formatXlm } from "@/lib/money";
import { Amount } from "./ui/amount";
import { ChipRing } from "./ui/chip-ring";

/** The pot as a chip: each payment lights a part of it. */
export function CollectionProgress({
  collection,
}: {
  collection: CollectionDetails;
}) {
  const { status, target, total } = collection;
  const percent = Number((total * 100n) / target);
  const raised = formatXlm(total);

  return (
    <div className="flex flex-col items-center gap-5 pt-2 text-center">
      <div
        role="progressbar"
        aria-label="Raised so far"
        aria-valuenow={Math.min(percent, 100)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={`${percent}% of the target`}
        className={`w-full max-w-64 rounded-full ${status === "Funded" ? "lit" : ""}`}
      >
        <ChipRing
          {...chipRing(collection)}
          tone={isOver(collection) ? "quiet" : "brand"}
        >
          {/* Sized to the ring, so that any amount fits inside it. */}
          <span
            className="leading-tight font-semibold tracking-tight tabular-nums"
            style={{ fontSize: `${Math.min(19, 90 / raised.length)}cqw` }}
          >
            {raised}
          </span>
          <span className="text-[7cqw] text-muted">XLM</span>
        </ChipRing>
      </div>
      <p className="text-lg text-muted">
        raised of <Amount stroops={target} className="text-text" /> target
      </p>
    </div>
  );
}
