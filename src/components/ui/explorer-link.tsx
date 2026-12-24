import { config } from "@/lib/config";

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
      className="inline-flex min-h-11 items-center text-primary underline underline-offset-4"
    >
      {short ? (
        <>
          Receipt
          <span className="sr-only"> on Stellar Expert (opens a new tab)</span>
        </>
      ) : (
        "View the receipt on Stellar Expert (opens a new tab)"
      )}
    </a>
  );
}
