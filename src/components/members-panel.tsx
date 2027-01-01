import { isOver, refundShare } from "@/lib/closed/rules";
import type { CollectionPageData } from "@/lib/collections";
import type { MemberPayment } from "@/lib/contract/types";
import { formatXlm } from "@/lib/money";
import type { Action } from "./action-dialog";
import { MembersPager } from "./members-pager";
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

  return (
    <Card aria-labelledby="members" className="space-y-4">
      <div>
        <h2 id="members" className="text-lg font-medium">
          Members
        </h2>
        <p className="text-muted">
          {paid} of {group.member_count} paid
          {collection.left > 0 && `, ${collection.left} got their share back`}
        </p>
      </div>
      <ul className="divide-y divide-border">
        {members.map((row) => {
          const { label, ...style } = describe(row);
          // Your own refund has its own button on this page.
          const canRefund =
            isOver(collection) &&
            row.member !== viewer?.address &&
            row.paid_at !== null &&
            !row.refunded &&
            row.chipped_back === null;
          return (
            <li
              key={row.member}
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3"
            >
              <div className="min-w-0 flex-[1_1_10rem]">
                <Address
                  address={row.member}
                  viewer={viewer?.address}
                  show="short"
                />
              </div>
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
                  Refund {formatXlm(refundShare(collection))} XLM
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      <MembersPager
        page={membersPage}
        count={group.member_count}
        onPage={onPage}
      />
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
