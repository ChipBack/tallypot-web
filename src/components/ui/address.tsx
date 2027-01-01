import { shortAddress } from "@/lib/address";
import { useNames } from "../names/names-provider";
import { PersonName } from "../names/person-name";
import { Icon } from "./icon";

/**
 * Someone's wallet, with the name they typed first if we know it. A name is never
 * shown without the address: nobody checks names, and two people can type the same one.
 */
export function Address({
  address,
  viewer,
  show = "full",
}: {
  address: string;
  /** The signed-in address, to mark it as "You". */
  viewer: string | undefined;
  /**
   * `full` has the whole address, for wherever a person has to check who it is, because
   * short ones can be made to look alike. `short` is for lists, and `inline` for sentences.
   */
  show?: "full" | "short" | "inline";
}) {
  const { names, sharedNames } = useNames();
  const name = names?.get(address);
  const isShared = sharedNames.has(address);
  const you = address === viewer && (
    <>
      {" "}
      <strong className="font-semibold whitespace-nowrap text-text">
        (you)
      </strong>
    </>
  );
  const shown = (
    <span
      className={`tabular-nums ${show === "full" ? "break-all" : "whitespace-nowrap"}`}
    >
      {show === "full" ? address : shortAddress(address)}
    </span>
  );

  if (!name) {
    return (
      <span>
        {shown}
        {you}
      </span>
    );
  }
  if (show === "inline") {
    return (
      <span>
        <PersonName>{name}</PersonName>{" "}
        <span className="font-normal text-muted">({shown})</span>
        {you}
        {isShared && (
          <span className="text-sm font-normal text-warning">
            {" "}
            (someone else uses this name too)
          </span>
        )}
      </span>
    );
  }
  return (
    <span>
      {show === "full" ? (
        <span className="block text-base">
          <PersonName>{name}</PersonName>{" "}
          <span className="text-sm font-normal text-muted">Unchecked name</span>
        </span>
      ) : (
        <>
          <PersonName>{name}</PersonName>{" "}
        </>
      )}
      <span className="text-sm font-normal text-muted">{shown}</span>
      {you}
      {isShared && (
        <span className="mt-1 flex gap-2 text-sm font-normal text-pretty text-warning">
          <Icon name="warning" className="mt-0.5 size-4" />
          Someone else here uses this name too. Check the address.
        </span>
      )}
    </span>
  );
}
