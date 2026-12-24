"use client";

import { useState } from "react";
import { StillOnNotice } from "./alerts/still-on-notice";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Loading } from "./ui/loading";
import { Notice } from "./ui/notice";
import { useAction } from "./use-action";
import { useWallet } from "./wallet-provider";

/** Lets someone without an open wallet create one or sign in. */
export function SignInPanel() {
  const { wallet, createWallet, signIn, retry } = useWallet();
  const { pending, error, run } = useAction();
  const [creating, setCreating] = useState(false);

  if (wallet.status === "loading") {
    return <Loading>Looking for your wallet…</Loading>;
  }
  if (wallet.status === "unsupported") {
    return (
      <Notice tone="warning">
        This browser cannot use passkeys, so it cannot open a wallet. Try a
        recent version of Chrome, Safari, Edge or Firefox.
      </Notice>
    );
  }
  if (wallet.status === "unavailable") {
    return (
      <div className="space-y-4">
        <Notice tone="error">
          We could not open your wallet. Check your connection.
        </Notice>
        <Button disabled={pending} onClick={() => run(retry)}>
          {pending ? "Trying…" : "Try again"}
        </Button>
      </div>
    );
  }

  function start(action: () => Promise<void>, isCreating: boolean) {
    setCreating(isCreating);
    void run(action);
  }

  return (
    <Card aria-label="Your wallet" className="space-y-4">
      <p>
        Your wallet opens with your fingerprint, face or screen lock. There is
        no password, and we pay the network fees.
      </p>
      <div className="grid gap-3">
        <Button disabled={pending} onClick={() => start(createWallet, true)}>
          {pending && creating ? "Creating your wallet…" : "Create a wallet"}
        </Button>
        <Button
          variant="secondary"
          disabled={pending}
          onClick={() => start(signIn, false)}
        >
          {pending && !creating ? "Signing in…" : "Sign in"}
        </Button>
      </div>
      {pending && (
        <Notice tone="info">
          Follow the prompt from your device when it appears. This can take up
          to a minute.
        </Notice>
      )}
      {error && <Notice tone="error">{error}</Notice>}
      <StillOnNotice />
      <p className="text-sm text-pretty text-muted">
        Already have a wallet? Choose Sign in, also on a new phone or from your
        Home Screen. If you lose your passkey, you lose the wallet. We cannot
        recover it.
      </p>
    </Card>
  );
}
