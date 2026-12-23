"use client";

import Link from "next/link";
import { useWallet } from "./wallet-provider";

export function SiteHeader() {
  const { wallet } = useWallet();

  return (
    <header className="border-b border-border">
      <p className="bg-warning-soft px-4 py-2 text-center text-sm font-medium text-warning">
        Testnet, test money only
      </p>
      <div className="mx-auto flex w-full max-w-lg items-center justify-between px-4 py-2 lg:in-[body:has([data-wide])]:max-w-5xl">
        <Link
          href="/"
          className="flex min-h-11 items-center text-xl font-bold tracking-tight"
        >
          ChipBack
        </Link>
        {wallet.status === "signed-in" && (
          <Link
            href="/"
            className="flex min-h-11 items-center gap-2 text-sm text-muted hover:text-text"
          >
            My wallet
            <span className="tabular-nums">…{wallet.address.slice(-4)}</span>
          </Link>
        )}
        {wallet.status === "signed-out" && (
          <span className="text-sm text-muted">Signed out</span>
        )}
      </div>
    </header>
  );
}
