import { waitFor } from "@/lib/reads";
import {
  approvePayout,
  cancelPayout,
  executePayout,
  type PayoutRequest,
  requestPayout,
} from "@/lib/collection-calls";
import type { CollectionDetails } from "@/lib/collections";
import { formatXlm } from "@/lib/money";
import { getPayout, type PayoutDetails } from "@/lib/payouts/payouts";
import type { SendingProblem } from "@/lib/payouts/rules";
import { formatDuration } from "@/lib/time";
import type { Action, ActionResult } from "../action-dialog";
import { Amount } from "../ui/amount";
import { Notice } from "../ui/notice";
import { Points } from "../ui/points";
import { PayoutFacts, PROBLEM_TEXT } from "./payout-facts";

export function requestPayoutAction(
  { id, balance }: CollectionDetails,
  officer: string,
  request: PayoutRequest,
): Action {
  return {
    title: `Ask to pay out ${formatXlm(request.amount)} XLM?`,
    review: (
      <div className="space-y-4">
        <PayoutFacts
          payout={{ ...request, requested_by: officer }}
          viewer={officer}
        />
        {request.amount === balance && (
          <p>This is all the money in the collection.</p>
        )}
        <p className="text-muted">
          Another officer has to approve it before anything happens.
        </p>
      </div>
    ),
    confirm: "Ask for this payout",
    call: requestPayout(officer, id, request),
    done: () => ({
      tone: "success",
      message: "Your request is in. Another officer has 14 days to approve it.",
    }),
  };
}

export function approvePayoutAction(
  { balance, notice }: CollectionDetails,
  payout: PayoutDetails,
  officer: string,
): Action {
  const wait = formatDuration(Number(notice));
  return {
    title: "Approve this payout?",
    review: (
      <div className="space-y-4">
        <p className="text-4xl font-semibold tracking-tight">
          <Amount stroops={payout.amount} />
        </p>
        <PayoutFacts payout={payout} viewer={officer} />
        <Points>
          {payout.amount === balance && (
            <li>
              <strong>This is all the money in the collection.</strong>
            </li>
          )}
          <li>Check the whole address with the person being paid.</li>
          <li>
            The money waits {wait}, and members can take their share back until
            it is sent.
          </li>
          <li>You cannot undo your approval.</li>
        </Points>
      </div>
    ),
    confirm: `Approve ${formatXlm(payout.amount)} XLM`,
    call: approvePayout(officer, payout.id),
    done: () => ({
      tone: "success",
      message: `Approved. The money can be sent in ${wait}.`,
    }),
  };
}

export function cancelPayoutAction(
  payout: PayoutDetails,
  viewer: string,
): Action {
  return {
    title: "Cancel this payout?",
    review: (
      <div className="space-y-4">
        <p className="text-3xl font-semibold tracking-tight">
          <Amount stroops={payout.amount} />
        </p>
        <PayoutFacts payout={payout} viewer={viewer} />
        <p className="text-muted">
          The money stays in the collection. You can ask again later.
        </p>
      </div>
    ),
    confirm: "Cancel the payout",
    call: cancelPayout(payout.id),
    done: () => ({ tone: "success", message: "The payout is cancelled." }),
  };
}

export function sendPayoutAction(
  payout: PayoutDetails,
  problem: SendingProblem | undefined,
  viewer: string | undefined,
): Action {
  return {
    title: `Send ${formatXlm(payout.amount)} XLM?`,
    review: (
      <div className="space-y-4">
        <PayoutFacts payout={payout} viewer={viewer} />
        {problem ? (
          <Notice tone="warning">
            {PROBLEM_TEXT[problem]} It will be recorded as failed, and nobody
            gets paid.
          </Notice>
        ) : (
          <p className="text-muted">
            The wait is over, so anyone can do this. The money can only go to
            the address above.
          </p>
        )}
      </div>
    ),
    confirm: "Send payment",
    call: executePayout(payout.id),
    done: () => describeSentPayout(payout.id),
  };
}

/** The contract can also end a payout as failed, so look how this one ended. */
async function describeSentPayout(id: number): Promise<ActionResult> {
  const payout = await waitFor(async () => {
    const latest = await getPayout(id);
    return latest.status === "Approved" ? undefined : latest;
  });
  switch (payout?.status) {
    case "Executed":
      return {
        tone: "success",
        message: (
          <>
            <Amount stroops={payout.amount} /> was sent.
          </>
        ),
      };
    case "Failed":
      return {
        tone: "warning",
        message:
          "The payout failed. Nobody was paid, and the money that is left stays in the collection.",
      };
    case "Cancelled":
      return {
        tone: "warning",
        message: "The payout was cancelled first. Nobody was paid.",
      };
    default:
      return {
        tone: "warning",
        message: "This payout has ended. The page will show how in a moment.",
      };
  }
}
