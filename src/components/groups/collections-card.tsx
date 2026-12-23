import Link from "next/link";
import type { GroupCollection } from "@/lib/groups/read";
import { formatDate } from "@/lib/time";
import { Amount } from "../ui/amount";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Notice } from "../ui/notice";
import { Pill, type PillStyle } from "../ui/pill";

const STATUS: Record<GroupCollection["status"], PillStyle & { label: string }> =
  {
    Open: { label: "Collecting", icon: "○", tone: "neutral" },
    Funded: { label: "Target reached", icon: "✓", tone: "good" },
    Failed: { label: "Closed, target missed", icon: "✕", tone: "bad" },
  };

export function CollectionsCard({
  data: collections,
  error,
  reload,
}: {
  data?: GroupCollection[];
  error?: string;
  reload: () => Promise<void>;
}) {
  return (
    <Card aria-labelledby="collections" className="space-y-5">
      <h2 id="collections" className="text-xl font-bold tracking-tight">
        Collections
      </h2>
      {error && (
        <>
          <Notice tone="error">{error}</Notice>
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        </>
      )}
      {!collections && !error && (
        <Notice tone="info">Loading collections…</Notice>
      )}
      {collections?.length === 0 && (
        <p className="text-muted">No collections yet.</p>
      )}
      {collections && collections.length > 0 && (
        <ul className="space-y-3">
          {collections.map((collection) => {
            const { label, ...pill } = STATUS[collection.status];
            return (
              <li key={collection.id}>
                <Link
                  href={`/collections/${collection.id}`}
                  className="block space-y-2 rounded-control border border-border px-4 py-4 hover:border-control"
                >
                  <span className="block text-lg font-semibold wrap-anywhere">
                    {collection.title}
                  </span>
                  <span className="block">
                    <Amount stroops={collection.total} /> of{" "}
                    <Amount stroops={collection.target} />
                  </span>
                  <Pill {...pill}>{label}</Pill>
                  <span className="block text-sm text-muted">
                    Deadline {formatDate(collection.deadline)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
