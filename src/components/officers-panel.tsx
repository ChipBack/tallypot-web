import type { ReactNode } from "react";
import type { CollectionPageData } from "@/lib/collections";
import { Address } from "./ui/address";
import { Card } from "./ui/card";

/** Members should see who can spend the money before they pay. */
export function OfficersPanel({
  data,
  children,
}: {
  data: Pick<CollectionPageData, "group" | "viewer">;
  children?: ReactNode;
}) {
  return (
    <Card aria-labelledby="officers" className="space-y-4">
      <h2 id="officers" className="text-xl font-bold tracking-tight">
        Officers
      </h2>
      <p className="text-pretty">
        Any two of them can spend the money once the target is reached.
      </p>
      <ol className="space-y-3">
        {data.group.officers.map((officer, index) => (
          <li key={officer} className="flex gap-3">
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary-hover"
            >
              {index + 1}
            </span>
            <span className="text-sm">
              <Address address={officer} viewer={data.viewer?.address} />
            </span>
          </li>
        ))}
      </ol>
      <p className="text-sm text-pretty text-muted">
        We cannot tell if one person controls several of these wallets. Check
        that you know each officer before you pay.
      </p>
      {children}
    </Card>
  );
}
