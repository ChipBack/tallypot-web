import Link from "next/link";
import { NEWEST_RECORDS } from "@/lib/contract-storage";
import { formatDate } from "@/lib/time";
import { CollectionStatusPill } from "../collection-summary";
import { Amount } from "../ui/amount";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import type { GroupPartProps } from "./group-view";
import { NewCollectionForm } from "./new-collection-form";

export function CollectionsCard({
  data,
  form,
  onForm,
  onAction,
}: GroupPartProps) {
  const { collections, hasAllCollections, viewer } = data;

  return (
    <Card aria-labelledby="collections" className="space-y-5">
      <h2 id="collections" className="text-xl font-bold tracking-tight">
        Collections
      </h2>
      {collections.length === 0 && (
        <p className="text-muted">
          {hasAllCollections
            ? "This group has not collected any money yet."
            : "This group has no recent collections."}
        </p>
      )}
      {collections.length > 0 && (
        <ul className="divide-y divide-border">
          {collections.map(({ id, title, status, total, target, deadline }) => (
            <li key={id} className="py-2 first:pt-0 last:pb-0">
              <Link
                href={`/collections/${id}`}
                className="block space-y-2 rounded-control py-2"
              >
                <span className="block text-lg font-semibold text-primary underline underline-offset-4 wrap-anywhere">
                  {title || `Collection ${id}`}
                </span>
                <span className="block">
                  <Amount stroops={total} /> of <Amount stroops={target} />
                </span>
                <span className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
                  <CollectionStatusPill status={status} />
                  {status === "Open" && <>Until {formatDate(deadline)}</>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {!hasAllCollections && (
        <p className="text-sm text-pretty text-muted">
          We can only look through the newest{" "}
          {NEWEST_RECORDS.toLocaleString("en")} collections of all groups. Open
          an older one by its number from your wallet page.
        </p>
      )}
      {viewer?.isOfficer &&
        (form === "collection" ? (
          <NewCollectionForm
            data={data}
            officer={viewer.address}
            onAction={onAction}
            onClose={() => onForm(undefined)}
          />
        ) : (
          <Button className="w-full" onClick={() => onForm("collection")}>
            Open a collection
          </Button>
        ))}
    </Card>
  );
}
