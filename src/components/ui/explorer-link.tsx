import { config } from "@/lib/config";

export function ExplorerLink({ hash }: { hash: string }) {
  return (
    <a
      href={`${config.explorerUrl}/tx/${hash}`}
      target="_blank"
      rel="noreferrer"
      className="inline-flex min-h-11 items-center text-primary underline underline-offset-4"
    >
      View the receipt on Stellar Expert (opens a new tab)
    </a>
  );
}
