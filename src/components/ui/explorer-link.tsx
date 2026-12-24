import { config } from "@/lib/config";
import { Icon } from "./icon";

export function ExplorerLink({
  hash,
  short = false,
}: {
  hash: string;
  /** Shows only "Receipt", for a list with one on every line. */
  short?: boolean;
}) {
  return (
    <a
      href={`${config.explorerUrl}/tx/${hash}`}
      target="_blank"
      rel="noreferrer"
      className="link inline-flex min-h-11 items-center gap-1.5"
    >
      {short ? (
        <>
          Receipt
          <span className="sr-only"> on Stellar Expert (opens a new tab)</span>
        </>
      ) : (
        "View the receipt on Stellar Expert (opens a new tab)"
      )}
      <Icon name="external" className="size-3.5" />
    </a>
  );
}
