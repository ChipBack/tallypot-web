"use client";

import type { ReactNode } from "react";
import { SignInPanel } from "./sign-in-panel";
import { useWallet } from "./wallet-provider";

/** A page about the open wallet. Without one, it asks the person to sign in. */
export function SignedInPage({
  title,
  children,
}: {
  title: string;
  children: (address: string) => ReactNode;
}) {
  const { wallet } = useWallet();

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      {wallet.status === "signed-in" ? (
        children(wallet.address)
      ) : (
        <SignInPanel />
      )}
    </div>
  );
}
