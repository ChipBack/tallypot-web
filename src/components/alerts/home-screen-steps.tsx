import { Notice } from "../ui/notice";

/** Apple only allows alerts from web apps that are on the Home Screen. */
export function HomeScreenSteps({ hasWallet }: { hasWallet: boolean }) {
  return (
    <div className="space-y-4">
      <p className="font-semibold text-pretty">
        On an iPhone or iPad, alerts only work from your Home Screen:
      </p>
      <ol className="list-decimal space-y-2 pl-5 text-pretty marker:text-muted">
        <li>
          Tap Share, then <strong>Add to Home Screen</strong>. If you cannot
          find it, open this page in Safari.
        </li>
        <li>Open ChipBack from your Home Screen.</li>
        <li>
          {hasWallet ? "Tap Sign in" : "Create your wallet there"}, then open
          the menu and choose Alerts.
        </li>
      </ol>
      <Notice tone="warning">
        {hasWallet ? (
          <>
            <strong>Your wallet may not open there.</strong> For now, a wallet
            may only open where you created it, and your Home Screen counts as
            another place. If signing in does not work, do not create a new
            wallet: your money is in this one. Keep using ChipBack here, and
            check your collections often.
          </>
        ) : (
          <>
            Do this before you create a wallet. For now, a wallet may only open
            where you created it. If you already have one, sign in where you
            made it.
          </>
        )}
      </Notice>
    </div>
  );
}
