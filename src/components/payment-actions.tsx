import { waitFor } from "@/lib/reads";
import {
  contractCloses,
  nextChipBackCloses,
  refundShare,
  sharesAreEqual,
} from "@/lib/closed/rules";
import { CAN_CLOSE, CLOSES_COLLECTION } from "@/lib/closed/wording";
import { chipBack, pay, refund } from "@/lib/collection-calls";
import { type CollectionDetails, readMembership } from "@/lib/collections";
import { chipBackShare } from "@/lib/payouts/rules";
import type { PayoutDetails } from "@/lib/payouts/payouts";
import { formatXlm } from "@/lib/money";
import { formatDuration } from "@/lib/time";
import type { Action } from "./action-dialog";
import { Address } from "./ui/address";
import { Amount } from "./ui/amount";
import { MovingShare } from "./ui/moving-share";
import { Points } from "./ui/points";

export function payAction(
  collection: CollectionDetails,
  viewer: string,
): Action {
  const { id, amount, balance, notice, status, total } = collection;
  const shareAfterPaying = chipBackShare({
    ...collection,
    total: total + amount,
    balance: balance + amount,
  });
  return {
    title: `Pay ${formatXlm(amount)} XLM?`,
    review: (
      <Points>
        {status === "Open" && (
          <li>If the target is missed, you can get all of it back.</li>
        )}
        <li>
          Once the target is reached, two officers can spend the money. Each
          payout waits {formatDuration(Number(notice))} first.
        </li>
        <li>
          While a payout waits, you can take back an equal share of what is
          left.{" "}
          {shareAfterPaying < amount && (
            <strong>
              Some of the money is already gone, so that would be{" "}
              <Amount stroops={shareAfterPaying} />, not all you paid.
            </strong>
          )}
        </li>
        {contractCloses() && <li>{CAN_CLOSE}</li>}
        <li>There is no network fee. We cover it.</li>
      </Points>
    ),
    confirm: `Pay ${formatXlm(amount)} XLM`,
    call: pay(viewer, id),
    done: () => ({
      tone: "success",
      picture: <MovingShare to="chip" />,
      message: (
        <>
          You have paid <Amount stroops={amount} />. We covered the network fee.
        </>
      ),
    }),
  };
}

export function refundAction(
  collection: CollectionDetails,
  member: string,
  viewer: string | undefined,
): Action {
  const amount = refundShare(collection);
  return {
    title: `Refund ${formatXlm(amount)} XLM?`,
    review: (
      <div className="space-y-3">
        <p>The money goes back to the wallet that paid it:</p>
        <p className="font-semibold">
          <Address address={member} viewer={viewer} />
        </p>
        {member !== viewer && (
          <p className="text-muted">
            Anyone can start a refund. It can only go to the person who paid.
          </p>
        )}
      </div>
    ),
    confirm: `Refund ${formatXlm(amount)} XLM`,
    call: refund(collection, member),
    done: () => ({
      tone: "success",
      picture: <MovingShare to="owner" />,
      message: (
        <>
          {/* Another refund could land first and change how it rounds. */}
          {sharesAreEqual(collection) ? (
            <Amount stroops={amount} />
          ) : (
            "The share"
          )}{" "}
          {member === viewer
            ? "is back in your wallet."
            : "went back to the person who paid."}
        </>
      ),
    }),
  };
}

export function chipBackAction(
  collection: CollectionDetails,
  payout: PayoutDetails,
  viewer: string,
): Action {
  const { amount, balance } = collection;
  const share = chipBackShare(collection);
  return {
    title: `Take back ${formatXlm(share)} XLM?`,
    review: (
      <Points>
        <li>
          <strong>You leave this collection for good.</strong> You cannot pay
          into it again.
        </li>
        <li>
          You get an equal share of the <Amount stroops={balance} /> that is
          left.{" "}
          {share < amount && (
            <strong>
              That is less than the <Amount stroops={amount} /> you paid,
              because some of the money is already gone.
            </strong>
          )}
        </li>
        <li>
          {nextChipBackCloses(collection) ? (
            <>
              <strong>{CLOSES_COLLECTION.what}</strong> {CLOSES_COLLECTION.then}
            </>
          ) : balance - share < payout.amount ? (
            "Without your share there is not enough money for this payout, so it should fail."
          ) : (
            "This payout can still go ahead. If enough people leave, it fails."
          )}
        </li>
      </Points>
    ),
    confirm: `Chip back ${formatXlm(share)} XLM`,
    call: chipBack(viewer, collection.id),
    done: async () => {
      const received = await waitFor(
        async () =>
          (await readMembership(collection, viewer)).payment?.chipped_back ??
          undefined,
      );
      return {
        tone: "success",
        picture: <MovingShare to="owner" />,
        message: (
          <>
            {received === undefined ? (
              "Your share"
            ) : (
              <Amount stroops={received} />
            )}{" "}
            is back in your wallet. You have left this collection.
          </>
        ),
      };
    },
  };
}
