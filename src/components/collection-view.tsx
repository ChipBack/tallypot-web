"use client";

import { useCallback } from "react";
import { type CollectionDetails, getCollection } from "@/lib/collections";
import { PayPanel } from "./pay-panel";
import { SignInPanel } from "./sign-in-panel";
import { Amount } from "./ui/amount";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Notice } from "./ui/notice";
import { useLoad } from "./use-load";
import { useWallet } from "./wallet-provider";

const STATUS = {
  Open: { label: "Collecting", icon: "○", style: "bg-background text-text" },
  Funded: {
    label: "Target reached",
    icon: "✓",
    style: "bg-primary-soft text-primary-hover",
  },
  Failed: {
    label: "Closed, target missed",
    icon: "✕",
    style: "bg-danger-soft text-danger",
  },
} as const;

export function CollectionView({ id }: { id: number }) {
  const { wallet } = useWallet();
  const {
    data: collection,
    error,
    reload,
  } = useLoad(useCallback(() => getCollection(id), [id]));

  if (!collection) {
    return error ? (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold tracking-tight">Collection {id}</h1>
        <Notice tone="error">{error}</Notice>
        <Button variant="secondary" onClick={reload}>
          Try again
        </Button>
      </div>
    ) : (
      <Notice tone="info">Loading collection {id}…</Notice>
    );
  }

  return (
    <div className="space-y-6">
      <CollectionSummary collection={collection} />
      {error && <Notice tone="error">{error}</Notice>}
      {wallet.status === "signed-in" ? (
        <PayPanel
          key={wallet.address}
          address={wallet.address}
          collectionId={id}
          amount={collection.amount}
          onPaid={reload}
        />
      ) : (
        <SignInPanel />
      )}
    </div>
  );
}

function CollectionSummary({ collection }: { collection: CollectionDetails }) {
  const { title, groupName, amount, total, target, deadline } = collection;
  const status = STATUS[collection.status];
  const percent = Number((total * 100n) / target);

  return (
    <Card aria-labelledby="title" className="space-y-6">
      <div className="space-y-3">
        <p
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold ${status.style}`}
        >
          <span aria-hidden="true">{status.icon}</span>
          {status.label}
        </p>
        <h1
          id="title"
          className="text-3xl font-bold tracking-tight text-balance wrap-anywhere"
        >
          {title}
        </h1>
        <p className="text-muted wrap-anywhere">{groupName}</p>
      </div>

      <div className="space-y-2">
        <p className="text-4xl font-bold tracking-tight">
          <Amount stroops={total} />
        </p>
        <div
          role="progressbar"
          aria-label="Raised so far"
          aria-valuenow={Math.min(percent, 100)}
          aria-valuetext={`${percent}% of the target`}
          className="h-3 overflow-hidden rounded-full bg-border"
        >
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${Math.min(percent, 100)}%` }}
          />
        </div>
        <p className="text-muted">
          raised of <Amount stroops={target} /> target
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-4 border-t border-border pt-5">
        <div>
          <dt className="text-sm text-muted">Each member pays</dt>
          <dd className="text-lg font-semibold">
            <Amount stroops={amount} />
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Deadline</dt>
          <dd className="text-lg font-semibold">
            {formatDate(deadline, { dateStyle: "medium" })}{" "}
            <span className="block text-sm font-normal text-muted">
              {formatDate(deadline, { timeStyle: "short" })}
            </span>
          </dd>
        </div>
      </dl>
    </Card>
  );
}

function formatDate(
  seconds: bigint,
  options: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat(undefined, options).format(
    new Date(Number(seconds) * 1000),
  );
}
