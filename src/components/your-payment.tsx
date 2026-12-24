"use client";

import { useCallback } from "react";
import { checkPayment } from "@/lib/collection-calls";
import type {
  CollectionDetails,
  CollectionPageData,
  Viewer,
} from "@/lib/collections";
import type { Action } from "./action-dialog";
import { AlertsOffer } from "./alerts/alerts-offer";
import { addMembersAction } from "./groups/group-actions";
import { payAction, refundAction } from "./payment-actions";
import { Amount } from "./ui/amount";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { CopyAddress } from "./ui/copy-address";
import { Notice } from "./ui/notice";
import { useLoad } from "./use-load";

interface PaymentProps {
  collection: CollectionDetails;
  viewer: Viewer;
  onAction: (action: Action) => void;
}

/** What the signed-in person has paid, or can pay, into this collection. */
export function YourPayment({
  data: { collection },
  viewer,
  onAction,
}: {
  data: CollectionPageData;
  viewer: Viewer;
  onAction: (action: Action) => void;
}) {
  if (viewer.payment) {
    return (
      <PaymentRecord
        collection={collection}
        viewer={viewer}
        onAction={onAction}
      />
    );
  }
  if (collection.status === "Failed") return null;
  if (!viewer.isMember) {
    return viewer.isOfficer ? (
      <Card aria-label="Your payment" className="space-y-4">
        <p className="text-pretty">
          You are an officer, but only members can pay. Add yourself as a member
          to pay too.
        </p>
        <Button
          className="w-full"
          onClick={() =>
            onAction(
              addMembersAction(viewer.address, collection.group_id, [
                viewer.address,
              ]),
            )
          }
        >
          Add me as a member
        </Button>
      </Card>
    ) : (
      <Card aria-label="Your payment" className="space-y-4">
        <Notice tone="warning">
          You are not a member of this group yet. Send this address to an
          officer so they can add you.
        </Notice>
        <CopyAddress address={viewer.address} />
      </Card>
    );
  }
  return (
    <PayPanel
      key={viewer.address}
      collection={collection}
      viewer={viewer}
      onAction={onAction}
    />
  );
}

function PaymentRecord({ collection, viewer, onAction }: PaymentProps) {
  const { payment, address } = viewer;
  const paid = <Amount stroops={collection.amount} />;

  if (payment?.refunded) {
    return (
      <Notice tone="success">
        <p className="text-lg font-semibold">
          <span aria-hidden="true">✓ </span>You were refunded {paid}
        </p>
      </Notice>
    );
  }
  if (payment && payment.chipped_back !== null) {
    return (
      <Notice tone="success">
        <p className="text-lg font-semibold">
          <span aria-hidden="true">✓ </span>You took back{" "}
          <Amount stroops={payment.chipped_back} />
        </p>
        <p>You have left this collection.</p>
      </Notice>
    );
  }
  if (collection.status === "Failed") {
    return (
      <Card aria-label="Your payment" className="space-y-4">
        <p className="text-lg">
          You paid <strong>{paid}</strong> and can get all of it back.
        </p>
        <Button
          className="w-full text-lg"
          onClick={() => onAction(refundAction(collection, address, address))}
        >
          Get my refund
        </Button>
      </Card>
    );
  }
  return (
    <Card aria-label="Your payment" className="space-y-5">
      <Notice tone="success">
        <p className="text-lg font-semibold">
          <span aria-hidden="true">✓ </span>You have paid {paid}
        </p>
      </Notice>
      <AlertsOffer address={address} />
    </Card>
  );
}

function PayPanel({ collection, viewer, onAction }: PaymentProps) {
  const { id, amount } = collection;
  const { address } = viewer;
  const check = useLoad(
    useCallback(() => checkPayment(address, id), [address, id]),
  );
  const problem = check.error ?? check.data?.problem;

  return (
    <Card aria-label="Your payment" className="space-y-4">
      {problem ? (
        <>
          <Notice tone={check.error ? "error" : "warning"}>{problem}</Notice>
          <Button variant="secondary" onClick={check.reload}>
            Check again
          </Button>
        </>
      ) : (
        <>
          <Button
            className="w-full text-lg"
            disabled={!check.data}
            onClick={() => onAction(payAction(collection, address))}
          >
            {check.data ? (
              <>
                Pay <Amount stroops={amount} />
              </>
            ) : (
              "Checking whether you can pay…"
            )}
          </Button>
          <p className="text-center text-sm text-muted">
            No network fee. We cover it.
          </p>
        </>
      )}
    </Card>
  );
}
