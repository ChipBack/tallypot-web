import type { ReactNode } from "react";
import { closedText } from "@/lib/closed/wording";
import type { CollectionPageData } from "@/lib/collections";
import { formatDate, formatDuration } from "@/lib/time";
import { Amount } from "./ui/amount";
import { Card } from "./ui/card";
import { Pill } from "./ui/pill";

const STATUS = {
  Open: { label: "Collecting", icon: "○", tone: "neutral" },
  Funded: { label: "Target reached", icon: "✓", tone: "good" },
  Failed: { label: "Target missed", icon: "✕", tone: "bad" },
  Closed: { label: "Closed", icon: "↩", tone: "neutral" },
} as const;

export function CollectionStatusPill({
  status,
}: {
  status: keyof typeof STATUS;
}) {
  const { label, icon, tone } = STATUS[status];
  return (
    <Pill tone={tone} icon={icon}>
      {label}
    </Pill>
  );
}

export function CollectionHeading({ data }: { data: CollectionPageData }) {
  const { collection, group } = data;

  return (
    <div className="space-y-3">
      <CollectionStatusPill status={collection.status} />
      <h1 className="text-3xl font-bold tracking-tight text-balance wrap-anywhere sm:text-4xl">
        {collection.title}
      </h1>
      <p className="text-muted wrap-anywhere">{group.name}</p>
    </div>
  );
}

export function CollectionSummary({ data }: { data: CollectionPageData }) {
  const { amount, balance, deadline, notice, status, target, total } =
    data.collection;
  const percent = Number((total * 100n) / target);
  const wait = formatDuration(Number(notice));
  const secondsLeft = Number(deadline) - data.ledgerTime;

  return (
    <Card aria-label="Progress" className="space-y-6">
      <div className="space-y-2">
        <p className="text-4xl font-bold tracking-tight sm:text-5xl">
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

      <p className="text-pretty">
        {status === "Open" && (
          <>
            The money is locked until the target is reached. If that does not
            happen by the deadline, everyone who paid can get it back.
          </>
        )}
        {status === "Funded" && (
          <>
            Officers can now ask to spend this money. Every payout waits {wait}{" "}
            first, so anyone who paid can take their share back.
          </>
        )}
        {status === "Failed" && (
          <>
            The target was missed, so nobody can spend this money. Everyone who
            paid can get it back.
          </>
        )}
        {status === "Closed" && closedText(data.collection)}
      </p>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-5 border-t border-border pt-5">
        <Fact label="Each member pays">
          <Amount stroops={amount} />
        </Fact>
        <Fact label="Payouts wait">{wait}</Fact>
        {balance !== total && (
          <Fact label="Still in the collection" wide>
            <Amount stroops={balance} />
          </Fact>
        )}
        <Fact label="Deadline" wide>
          {formatDate(deadline)}
          {status === "Open" && (
            <span className="block text-sm font-normal text-muted">
              {formatDuration(secondsLeft)} left
            </span>
          )}
        </Fact>
      </dl>
    </Card>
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
    <div className={wide ? "col-span-2" : ""}>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-lg font-semibold">{children}</dd>
    </div>
  );
}
