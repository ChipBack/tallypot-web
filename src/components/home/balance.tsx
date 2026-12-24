import { BigAmount } from "../ui/big-amount";
import { IconButton } from "../ui/icon-button";
import { Notice } from "../ui/notice";

/** The first thing people look for, with a way to hide it from people nearby. */
export function Balance({
  stroops,
  error,
  hidden,
  onToggle,
}: {
  /** Missing until it has loaded. */
  stroops: bigint | undefined;
  error: string | undefined;
  hidden: boolean;
  onToggle: () => void;
}) {
  return (
    <section aria-labelledby="balance" className="space-y-4 text-center">
      <div>
        <div className="flex items-center justify-center gap-0.5 text-muted">
          <h2 id="balance">Balance</h2>
          <IconButton
            icon={hidden ? "eye-off" : "eye"}
            label={hidden ? "Show amounts" : "Hide amounts"}
            onClick={onToggle}
          />
        </div>
        <p
          aria-live="polite"
          className="text-[clamp(2rem,13vw,3.5rem)] leading-tight"
        >
          {hidden ? (
            <>
              <span className="sr-only">Hidden</span>
              <span aria-hidden="true" className="font-semibold tracking-wider">
                •••••
              </span>
            </>
          ) : stroops === undefined ? (
            <span className="text-faint">…</span>
          ) : (
            <BigAmount stroops={stroops} />
          )}
        </p>
      </div>
      {error && (
        <div className="mx-auto max-w-lg text-left">
          <Notice tone="error">{error}</Notice>
        </div>
      )}
    </section>
  );
}
