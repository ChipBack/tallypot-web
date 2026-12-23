"use client";

import type { CollectionPageData, Viewer } from "@/lib/collections";
import type { PayoutDetails } from "@/lib/payouts/payouts";
import {
  canCancel,
  chipBackShare,
  payoutPhase,
  sendingProblem,
} from "@/lib/payouts/rules";
import { formatDate } from "@/lib/time";
import type { Action } from "../action-dialog";
import { chipBackAction } from "../payment-actions";
import { Amount } from "../ui/amount";
import { Button } from "../ui/button";
import { Notice } from "../ui/notice";
import { Countdown } from "./countdown";
import { cancelPayoutAction, sendPayoutAction } from "./payout-actions";
import { PayoutFacts, PROBLEM_TEXT } from "./payout-facts";

/** An approved payout that has not been paid: the last chance to leave. */
export function WaitingPayout({
  data,
  payout,
  onAction,
}: {
  data: CollectionPageData;
  payout: PayoutDetails;
  onAction: (action: Action) => void;
}) {
  const { collection, viewer, ledgerTime } = data;
  const ready = payoutPhase(payout, ledgerTime) === "ready";
  const problem = sendingProblem(payout, data);

  return (
    <section
      aria-labelledby="waiting-payout"
      className="space-y-5 rounded-card border-2 border-warning bg-surface p-5 sm:p-7"
    >
      <div className="-mx-5 -mt-5 space-y-4 rounded-t-[calc(var(--radius-card)-2px)] bg-warning-soft p-5 text-warning sm:-mx-7 sm:-mt-7 sm:p-7">
        <h2 id="waiting-payout" className="text-lg font-semibold">
          {ready
            ? "The wait is over. This payout can be sent now."
            : "This payout can leave in"}
        </h2>
        {!ready && (
          <Countdown
            until={Number(payout.payable_at)}
            total={Number(collection.notice)}
          />
        )}
      </div>

      <div>
        <p className="text-5xl font-bold tracking-tight">
          <Amount stroops={payout.amount} />
        </p>
        {payout.amount === collection.balance && (
          <p className="mt-1 font-semibold">
            All the money in this collection
          </p>
        )}
      </div>
      <PayoutFacts payout={payout} viewer={viewer?.address} />
      {problem && (
        <Notice tone="warning">
          <strong>This payout will fail.</strong> {PROBLEM_TEXT[problem]}
        </Notice>
      )}

      <div className="space-y-3">
        <ChipBack
          data={data}
          viewer={viewer}
          onChipBack={(address) =>
            onAction(chipBackAction(collection, payout, address))
          }
        />
        {ready && (
          <>
            <Button
              variant="secondary"
              className="w-full"
              onClick={() =>
                onAction(sendPayoutAction(payout, problem, viewer?.address))
              }
            >
              Send payment
            </Button>
            <p className="text-center text-sm text-pretty text-muted">
              Anyone can send it until {formatDate(payout.expires_at)}.
            </p>
          </>
        )}
        {viewer && canCancel(payout, viewer.address, ledgerTime) && (
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => onAction(cancelPayoutAction(payout, viewer.address))}
          >
            Cancel this payout
          </Button>
        )}
      </div>
    </section>
  );
}

function ChipBack({
  data,
  viewer,
  onChipBack,
}: {
  data: CollectionPageData;
  viewer: Viewer | undefined;
  onChipBack: (address: string) => void;
}) {
  if (!viewer) {
    return (
      <p className="text-pretty">
        Anyone who paid can take their share back until the money is sent. Sign
        in to see yours.
      </p>
    );
  }
  const { payment } = viewer;
  if (!payment) {
    return (
      <p className="text-pretty text-muted">
        Anyone who paid can take their share back until the money is sent.
      </p>
    );
  }
  if (payment.chipped_back !== null) {
    return (
      <p className="font-semibold text-primary-hover">
        <span aria-hidden="true">✓ </span>You took back{" "}
        <Amount stroops={payment.chipped_back} />. Your money is not in this
        payout.
      </p>
    );
  }
  return (
    <>
      <Button
        className="w-full text-xl"
        onClick={() => onChipBack(viewer.address)}
      >
        Chip back <Amount stroops={chipBackShare(data.collection)} />
      </Button>
      <p className="text-center text-sm text-pretty text-muted">
        Not happy with this? Take your share back before the money leaves.
      </p>
    </>
  );
}
