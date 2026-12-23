import {
  type CollectionPageData,
  MEMBERS_PER_PAGE,
} from "@/lib/collections";
import type { MemberPayment } from "@/lib/contract/types";
import { formatXlm } from "@/lib/money";
import type { Action } from "./action-dialog";
import { refundAction } from "./payment-actions";
import { Address } from "./ui/address";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Pill, type PillStyle } from "./ui/pill";

export function MembersPanel({
  data,
  onAction,
  onPage,
}: {
  data: CollectionPageData;
  onAction: (action: Action) => void;
  onPage: (page: number) => void;
}) {
  const { collection, group, members, membersPage, viewer } = data;
  const paid = Number(collection.total / collection.amount);
  const first = membersPage * MEMBERS_PER_PAGE;
  const last = first + members.length;

  return (
    <Card aria-labelledby="members" className="space-y-4">
      <div>
        <h2 id="members" className="text-xl font-bold tracking-tight">
          Members
        </h2>
        <p className="text-muted">
          {paid} of {group.member_count} paid
          {collection.left > 0 && `, ${collection.left} took their share back`}
        </p>
      </div>
      <ul className="divide-y divide-border">
        {members.map((row) => {
          const { label, ...style } = describe(row);
          // Your own refund has its own button on this page.
          const canRefund =
            collection.status === "Failed" &&
            row.member !== viewer?.address &&
            row.paid_at !== null &&
            !row.refunded;
          return (
            <li
              key={row.member}
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3"
            >
              <Address address={row.member} viewer={viewer?.address} short />
              <Pill {...style}>{label}</Pill>
              {canRefund && (
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() =>
                    onAction(
                      refundAction(collection, row.member, viewer?.address),
                    )
                  }
                >
                  Refund {formatXlm(collection.amount)} XLM
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      {group.member_count > MEMBERS_PER_PAGE && (
        <nav
          aria-label="Members pages"
          className="flex items-center justify-between gap-3"
        >
          <Button
            variant="secondary"
            disabled={membersPage === 0}
            onClick={() => onPage(membersPage - 1)}
          >
            Previous
          </Button>
          <p role="status" className="text-center text-sm text-muted">
            {first + 1} to {last} of {group.member_count}
          </p>
          <Button
            variant="secondary"
            disabled={last >= group.member_count}
            onClick={() => onPage(membersPage + 1)}
          >
            Next
          </Button>
        </nav>
      )}
    </Card>
  );
}

function describe(row: MemberPayment): PillStyle & { label: string } {
  if (row.refunded) return { label: "Refunded", icon: "↩", tone: "neutral" };
  if (row.chipped_back !== null) {
    return {
      label: `Took back ${formatXlm(row.chipped_back)} XLM`,
      icon: "↩",
      tone: "waiting",
    };
  }
  if (row.paid_at !== null) return { label: "Paid", icon: "✓", tone: "good" };
  return { label: "Not paid", icon: "○", tone: "neutral" };
}
