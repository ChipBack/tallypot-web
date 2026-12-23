"use client";

import { useState } from "react";
import type { CollectionPageData } from "@/lib/collections";
import type { PayoutDetails } from "@/lib/payouts/payouts";
import {
  approvalProblem,
  canCancel,
  findLivePayout,
  payoutPhase,
} from "@/lib/payouts/rules";
import { formatDate } from "@/lib/time";
import type { Action } from "../action-dialog";
import { Address } from "../ui/address";
import { Amount } from "../ui/amount";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Pill } from "../ui/pill";
import { approvePayoutAction, cancelPayoutAction } from "./payout-actions";
import { PayoutFacts } from "./payout-facts";
import { RequestPayoutForm } from "./request-payout-form";

const ENDED = {
  expired: { label: "Expired", icon: "–", tone: "neutral" },
  paid: { label: "Paid", icon: "✓", tone: "good" },
  failed: { label: "Failed, not paid", icon: "✕", tone: "bad" },
  cancelled: { label: "Cancelled", icon: "–", tone: "neutral" },
} as const;
type EndResult = (typeof ENDED)[keyof typeof ENDED];

const SHOWN_AT_FIRST = 5;

interface PanelProps {
  data: CollectionPageData;
  onAction: (action: Action) => void;
}

export function PayoutsPanel({ data, onAction }: PanelProps) {
  const { collection, viewer, payouts, ledgerTime } = data;
  const [asking, setAsking] = useState(false);
  const [showAll, setShowAll] = useState(false);
  if (collection.status !== "Funded") return null;

  const requests: PayoutDetails[] = [];
  const ended: { payout: PayoutDetails; result: EndResult }[] = [];
  let live = false;
  for (const payout of payouts) {
    const phase = payoutPhase(payout, ledgerTime);
    if (phase === "requested") requests.push(payout);
    // The live payout has its own card at the top of the page.
    else if (phase === "waiting" || phase === "ready") live = true;
    else ended.push({ payout, result: ENDED[phase] });
  }
  const shown = showAll ? ended : ended.slice(0, SHOWN_AT_FIRST);

  return (
    <Card aria-labelledby="payouts" className="space-y-5">
      <h2 id="payouts" className="text-xl font-bold tracking-tight">
        Payouts
      </h2>
      {payouts.length === 0 && (
        <p className="text-muted">Nobody has asked to spend this money yet.</p>
      )}
      {live && (
        <p className="text-muted">
          One payout is waiting. See the top of this page.
        </p>
      )}

      {requests.map((payout) => (
        <PayoutRequest
          key={payout.id}
          data={data}
          payout={payout}
          onAction={onAction}
        />
      ))}

      {shown.length > 0 && (
        <ul className="divide-y divide-border">
          {shown.map(({ payout, result: { label, ...style } }) => (
            <li key={payout.id} className="space-y-2 py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Amount
                  stroops={payout.amount}
                  className="text-xl font-semibold"
                />
                <Pill {...style}>{label}</Pill>
              </div>
              <p className="text-sm text-muted wrap-anywhere">
                To{" "}
                <Address
                  address={payout.payee}
                  viewer={viewer?.address}
                  short
                />
                {payout.note && <>, for {payout.note}</>}
              </p>
            </li>
          ))}
        </ul>
      )}
      {ended.length > shown.length && (
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => setShowAll(true)}
        >
          Show all {ended.length}
        </Button>
      )}

      {viewer?.isOfficer &&
        collection.balance > 0n &&
        (asking ? (
          <RequestPayoutForm
            collection={collection}
            officer={viewer.address}
            onAction={onAction}
            onClose={() => setAsking(false)}
          />
        ) : (
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => setAsking(true)}
          >
            Ask for a payout
          </Button>
        ))}
    </Card>
  );
}

function PayoutRequest({
  data,
  payout,
  onAction,
}: PanelProps & { payout: PayoutDetails }) {
  const { collection, viewer, payouts, ledgerTime } = data;
  const problem =
    viewer?.isOfficer &&
    approvalProblem(
      payout,
      viewer.address,
      data,
      findLivePayout(payouts, ledgerTime),
    );

  return (
    <article className="space-y-4 rounded-control border border-border p-4">
      <Pill tone="waiting" icon="○">
        Needs a second officer
      </Pill>
      <p className="text-3xl font-bold tracking-tight">
        <Amount stroops={payout.amount} />
      </p>
      <PayoutFacts payout={payout} viewer={viewer?.address} />
      <p className="text-sm text-muted">
        Can be approved until {formatDate(payout.expires_at)}.
      </p>
      {viewer?.isOfficer &&
        (problem ? (
          <p className="text-pretty">{problem}</p>
        ) : (
          <Button
            className="w-full"
            onClick={() =>
              onAction(approvePayoutAction(collection, payout, viewer.address))
            }
          >
            Review and approve
          </Button>
        ))}
      {viewer && canCancel(payout, viewer.address, ledgerTime) && (
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => onAction(cancelPayoutAction(payout, viewer.address))}
        >
          Cancel this request
        </Button>
      )}
    </article>
  );
}
