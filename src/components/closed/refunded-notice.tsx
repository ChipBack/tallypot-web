"use client";

import { useCallback } from "react";
import { findRefund } from "@/lib/closed/my-refund";
import { provenRefund } from "@/lib/closed/rules";
import type { CollectionDetails } from "@/lib/collections";
import { Amount } from "../ui/amount";
import { Notice } from "../ui/notice";
import { useLoad } from "../use-load";
import { useRefresh } from "../use-refresh";

const REFRESH_MS = 15_000;

interface RefundProps {
  collection: CollectionDetails;
  member: string;
}

/** Says that the signed-in member was refunded, and how much if we know it. */
export function RefundedNotice({ collection, member }: RefundProps) {
  const amount = provenRefund(collection);
  return (
    <Notice tone="success">
      <p className="text-lg font-semibold">
        <span aria-hidden="true">✓ </span>
        {amount === undefined ? (
          <RefundFromHistory collection={collection} member={member} />
        ) : (
          <Refunded amount={amount} />
        )}
      </p>
    </Notice>
  );
}

function RefundFromHistory({
  collection: { id, group_id },
  member,
}: RefundProps) {
  const { data: amount, reload } = useLoad(
    useCallback(
      () => findRefund(group_id, id, member),
      [group_id, id, member],
    ),
  );
  // The backend can be asleep, or a few seconds behind the contract.
  useRefresh(
    useCallback(async () => {
      if (amount === undefined) await reload();
    }, [amount, reload]),
    REFRESH_MS,
  );
  return amount === undefined ? (
    "You got your share back"
  ) : (
    <Refunded amount={amount} />
  );
}

function Refunded({ amount }: { amount: bigint }) {
  return (
    <>
      You were refunded <Amount stroops={amount} />
    </>
  );
}
