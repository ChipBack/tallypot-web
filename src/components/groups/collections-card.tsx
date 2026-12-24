import Link from "next/link";
import { chipRing } from "@/lib/chip-ring";
import { isOver } from "@/lib/closed/rules";
import { NEWEST_RECORDS } from "@/lib/contract-storage";
import { formatDate } from "@/lib/time";
import { CollectionStatusPill } from "../collection-summary";
import { Amount } from "../ui/amount";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { ChipRing } from "../ui/chip-ring";
import { Icon } from "../ui/icon";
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
      <h2 id="collections" className="text-lg font-medium">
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
        <ul className="space-y-2">
          {collections.map((collection) => {
            const { id, title, status, total, target, deadline } = collection;
            return (
              <li key={id}>
                <Link
                  href={`/collections/${id}`}
                  className="-mx-2 flex items-start gap-4 rounded-control p-2 transition-colors hover:bg-raised/60"
                >
                  <ChipRing
                    {...chipRing(collection)}
                    tone={isOver({ status }) ? "quiet" : "brand"}
                    className="mt-1 w-12 shrink-0"
                  />
                  <span className="min-w-0 flex-1 space-y-2">
                    <span className="block text-lg font-medium wrap-anywhere">
                      {title || `Collection ${id}`}
                    </span>
                    <span className="block text-muted">
                      <Amount stroops={total} className="text-text" /> of{" "}
                      <Amount stroops={target} />
                    </span>
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
                      <CollectionStatusPill status={status} />
                      {status === "Open" && <>Until {formatDate(deadline)}</>}
                    </span>
                  </span>
                  <Icon name="next" className="mt-4 size-5 text-muted" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {!hasAllCollections && (
        <p className="text-sm text-pretty text-muted">
          We can only look through the newest{" "}
          {NEWEST_RECORDS.toLocaleString("en")} collections of all groups. Open
          an older one by its number from Home.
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
            Start a new collection
          </Button>
        ))}
      {viewer && !viewer.isOfficer && (
        <p className="text-sm text-pretty text-muted">
          Only an officer of this group can start a new collection.
        </p>
      )}
    </Card>
  );
}
