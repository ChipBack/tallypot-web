import type { PayoutDetails } from "@/lib/payouts/payouts";
import { Amount } from "../ui/amount";
import { Card } from "../ui/card";

/** A payout that was approved, but whose collection closed before it was sent. */
export function StoppedPayout({ payout }: { payout: PayoutDetails }) {
  return (
    <Card aria-label="Stopped payout" className="text-pretty">
      <strong>
        The payout of <Amount stroops={payout.amount} /> can never be sent.
      </strong>{" "}
      The collection closed first, so the money goes back to the members.
    </Card>
  );
}
