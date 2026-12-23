import { shortAddress } from "@/lib/address";

/**
 * Someone's wallet address. Show it in full wherever a person has to check who
 * it is, because short forms can be made to look alike.
 */
export function Address({
  address,
  viewer,
  short = false,
}: {
  address: string;
  /** The signed-in address, to mark it as "You". */
  viewer: string | undefined;
  short?: boolean;
}) {
  return (
    <span className={short ? "whitespace-nowrap" : "break-all"}>
      <span className="tabular-nums">
        {short ? shortAddress(address) : address}
      </span>
      {address === viewer && <strong className="font-semibold"> (you)</strong>}
    </span>
  );
}
