import type { ReactNode } from "react";
import type { PayoutDetails } from "@/lib/payouts/payouts";
import type { SendingProblem } from "@/lib/payouts/rules";
import { Address } from "../ui/address";

export const PROBLEM_TEXT: Record<SendingProblem, string> = {
  "not-enough-money":
    "Members took their share back, so there is not enough money left for it.",
  "officer-replaced": "An officer who signed it has been replaced since then.",
};

/** Who gets a payout, why, and who stands behind it. */
export function PayoutFacts({
  payout,
  viewer,
}: {
  payout: Pick<PayoutDetails, "payee" | "note" | "requested_by"> &
    Partial<Pick<PayoutDetails, "approved_by">>;
  viewer: string | undefined;
}) {
  const { payee, note, requested_by, approved_by } = payout;
  return (
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] gap-3">
      <Fact label="Paid to" wide>
        <Address address={payee} viewer={viewer} />
      </Fact>
      <Fact label="What it is for" wide>
        {note || <span className="text-muted">No reason given</span>}
      </Fact>
      <Fact label="Asked for by">
        <Address address={requested_by} viewer={viewer} show="short" />
      </Fact>
      {approved_by && (
        <Fact label="Approved by">
          <Address address={approved_by} viewer={viewer} show="short" />
        </Fact>
      )}
    </dl>
  );
}

function Fact({
  label,
  wide = false,
  children,
}: {
  label: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={wide ? "col-span-full" : ""}>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="font-medium wrap-anywhere">{children}</dd>
    </div>
  );
}
