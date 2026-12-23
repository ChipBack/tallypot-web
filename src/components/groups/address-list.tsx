import { Address } from "../ui/address";

/** Whole addresses, for checking before you sign. */
export function AddressList({
  addresses,
  viewer,
}: {
  addresses: string[];
  viewer: string | undefined;
}) {
  return (
    <ol className="list-decimal space-y-2 pl-6 text-sm marker:text-muted">
      {addresses.map((address) => (
        <li key={address}>
          <Address address={address} viewer={viewer} />
        </li>
      ))}
    </ol>
  );
}
