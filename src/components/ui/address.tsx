import { shortAddress } from "@/lib/address";
import { useNames } from "../names/names-provider";
import { PersonName } from "../names/person-name";

/**
 * Someone's wallet address. Show it in full wherever a person has to check who
 * it is, because short forms can be made to look alike. A name that somebody typed
 * is only ever shown beside the address: two people can type the same one.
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
  const name = useNames().names?.get(address);
  return (
    <span>
      {name && short && (
        <>
          <PersonName>{name}</PersonName>{" "}
        </>
      )}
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
      {name && !short && (
        <span className="block text-sm font-normal text-muted">
          Unchecked name: <PersonName>{name}</PersonName>
        </span>
      )}
    </span>
  );
}
