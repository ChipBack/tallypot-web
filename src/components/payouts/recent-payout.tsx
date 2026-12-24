import type { CollectionPageData } from "@/lib/collections";
import type { PayoutDetails } from "@/lib/payouts/payouts";
import { failureReason, payoutPhase } from "@/lib/payouts/rules";
import { Amount } from "../ui/amount";
import { Card } from "../ui/card";
import { PayoutFacts, PROBLEM_TEXT } from "./payout-facts";

const RECENT_SECONDS = 86_400;

/** How the last approved payout ended, for a day after its wait was over. */
export function RecentPayout({ data }: { data: CollectionPageData }) {
  const payout = findRecent(data);
  if (!payout) return null;
  const paid = payout.status === "Executed";
  const reason = failureReason(payout, data.group);

  return (
    <Card aria-labelledby="recent-payout" className="space-y-5">
      <div
        className={`-mx-5 -mt-5 rounded-t-[calc(var(--radius-card)-1px)] p-5 sm:-mx-7 sm:-mt-7 sm:p-7 ${
          paid
            ? "bg-primary-soft text-primary-hover"
            : "bg-danger-soft text-danger"
        }`}
      >
        <h2 id="recent-payout" className="text-2xl font-bold tracking-tight">
          <span aria-hidden="true">{paid ? "✓ " : "✕ "}</span>
          {paid ? "Payout sent" : "Payout failed"}
        </h2>
      </div>
      <p className="text-lg text-pretty">
        {paid ? (
          <>
            <Amount stroops={payout.amount} className="font-semibold" /> was
            paid out.
          </>
        ) : (
          <>
            Nobody was paid the{" "}
            <Amount stroops={payout.amount} className="font-semibold" />.{" "}
            {data.collection.status === "Closed"
              ? "Money cannot be paid out of a closed collection."
              : reason
                ? PROBLEM_TEXT[reason]
                : "Either there was not enough money left, or an officer who signed it had been replaced."}
          </>
        )}
      </p>
      <PayoutFacts payout={payout} viewer={data.viewer?.address} />
    </Card>
  );
}

function findRecent({
  payouts,
  ledgerTime,
}: CollectionPageData): PayoutDetails | undefined {
  return payouts
    .filter(
      (payout) =>
        ["paid", "failed"].includes(payoutPhase(payout, ledgerTime)) &&
        ledgerTime - Number(payout.payable_at) < RECENT_SECONDS,
    )
    .sort((a, b) => Number(b.payable_at) - Number(a.payable_at))[0];
}
