import type { OfficerSwap } from "@/lib/groups/calls";
import { Address } from "../ui/address";

/** Who leaves and who takes over, with whole addresses to compare. */
export function SwapFacts({
  swap,
  viewer,
}: {
  swap: OfficerSwap;
  viewer: string | undefined;
}) {
  return (
    <dl className="space-y-3">
      <div>
        <dt className="text-sm text-muted">Officer who leaves</dt>
        <dd className="font-semibold">
          <Address address={swap.old} viewer={viewer} />
        </dd>
      </div>
      <div>
        <dt className="text-sm text-muted">New officer</dt>
        <dd className="font-semibold">
          <Address address={swap.new} viewer={viewer} />
        </dd>
      </div>
    </dl>
  );
}
