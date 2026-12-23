import { Address } from "../ui/address";

/** People's full addresses, one per line. */
export function AddressList({
  addresses,
  viewer,
}: {
  addresses: string[];
  viewer: string | undefined;
}) {
  return (
    <ol className="max-h-72 space-y-3 overflow-y-auto">
      {addresses.map((address) => (
        <li
          key={address}
          className="rounded-control bg-background px-4 py-3 text-sm"
        >
          <Address address={address} viewer={viewer} />
        </li>
      ))}
    </ol>
  );
}
