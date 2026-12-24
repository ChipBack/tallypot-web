"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAlerts } from "./alerts/alerts-provider";
import { isTab } from "./tab-bar";
import { IconButton, IconLink } from "./ui/icon-button";
import { useWallet } from "./wallet-provider";

export function SiteHeader() {
  const { wallet } = useWallet();
  const signedIn = wallet.status === "signed-in";

  return (
    <header className="mx-auto w-full max-w-lg px-4 pt-[env(safe-area-inset-top)] lg:max-w-5xl">
      <p className="flex items-center justify-center gap-2 py-2 text-center text-xs text-warning">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-warning" />
        Testnet, test money only
      </p>
      <div className="grid min-h-16 grid-cols-[1fr_auto_1fr] items-center gap-2">
        <Link
          href="/"
          className="order-2 flex min-h-11 items-center font-wordmark text-[min(1.25rem,7vw)] font-semibold lg:order-none lg:justify-self-start lg:text-2xl"
        >
          ChipBack
        </Link>
        <div className="order-1 lg:invisible lg:order-2">
          <StartButton signedIn={signedIn} />
        </div>
        <div className="order-3 justify-self-end">
          {signedIn && <Shortcuts />}
          {wallet.status === "signed-out" && (
            <span className="text-sm text-muted">Signed out</span>
          )}
        </div>
      </div>
    </header>
  );
}

/** Goes back, because an app on a Home Screen has no browser button for it. */
function StartButton({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname();
  const router = useRouter();

  if (!isTab(pathname)) {
    return (
      <IconButton
        icon="back"
        label="Back"
        className="glass"
        onClick={() =>
          window.history.length > 1 ? router.back() : router.push("/")
        }
      />
    );
  }
  return signedIn ? (
    <IconLink
      href="/address"
      icon="person"
      label="My address"
      className="glass"
    />
  ) : null;
}

function Shortcuts() {
  const { status } = useAlerts();
  // Only when alerts need attention. Not having them on is somebody's choice.
  const stopped = status?.state === "stopped" || status?.state === "blocked";

  return (
    <div className="glass flex rounded-full px-1">
      <IconLink href="/send" icon="up" label="Send" />
      <div className="relative">
        <IconLink
          href="/alerts"
          icon="bell"
          label={stopped ? "Alerts, not working" : "Alerts"}
        />
        {stopped && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 right-2.5 size-2.5 rounded-full border-2 border-surface bg-warning"
          />
        )}
      </div>
    </div>
  );
}
