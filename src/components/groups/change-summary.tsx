import { Address } from "../ui/address";

/** Who leaves and who joins, in full so people can check them. */
export function ChangeSummary({
  old,
  replacement,
  viewer,
}: {
  old: string;
  replacement: string;
  viewer: string | undefined;
}) {
  return (
    <dl className="space-y-3">
      <div className="rounded-control bg-danger-soft px-4 py-3">
        <dt className="font-semibold text-danger">Leaves</dt>
        <dd className="text-sm">
          <Address address={old} viewer={viewer} />
        </dd>
      </div>
      <div className="rounded-control bg-primary-soft px-4 py-3">
        <dt className="font-semibold text-primary-hover">Joins</dt>
        <dd className="text-sm">
          <Address address={replacement} viewer={viewer} />
        </dd>
      </div>
    </dl>
  );
}
