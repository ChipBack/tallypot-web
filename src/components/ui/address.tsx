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
    <span>
      <span
        className={`tabular-nums ${short ? "whitespace-nowrap" : "break-all"}`}
      >
        {short ? shortAddress(address) : address}
      </span>
      {address === viewer && (
        <>
          {" "}
          <strong className="font-semibold whitespace-nowrap">(you)</strong>
        </>
      )}
    </span>
  );
}
