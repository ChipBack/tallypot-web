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
      <Notice tone="info">
        {hasWallet
          ? "Sign in opens this same wallet, with the same money. Do not create a new one."
          : "If you already have a wallet, tap Sign in there instead. It opens the same wallet."}
      </Notice>
    </div>
  );
}
