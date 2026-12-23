"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { retry as retryRead } from "@/lib/reads";
import * as wallet from "@/lib/wallet/wallet";

export type WalletState =
  | { status: "loading" | "unsupported" | "unavailable" | "signed-out" }
  | { status: "signed-in"; address: string };

interface WalletContextValue {
  wallet: WalletState;
  createWallet: () => Promise<void>;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  /** Tries again to reopen the last wallet. */
  retry: () => Promise<void>;
}

const WalletContext = createContext<WalletContextValue | undefined>(undefined);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<WalletState>({ status: "loading" });

  const retry = useCallback(
    () => reopenWallet().then((next) => setState(next)),
    [],
  );

  useEffect(() => {
    void retry();
  }, [retry]);

  async function createWallet() {
    setState({ status: "signed-in", address: await wallet.createWallet() });
  }

  async function signIn() {
    setState({ status: "signed-in", address: await wallet.signIn() });
  }

  async function signOut() {
    await wallet.signOut();
    setState({ status: "signed-out" });
  }

  return (
    <WalletContext
      value={{ wallet: state, createWallet, signIn, signOut, retry }}
    >
      {children}
    </WalletContext>
  );
}

export function useWallet(): WalletContextValue {
  const value = useContext(WalletContext);
  if (!value) throw new Error("useWallet needs a WalletProvider above it");
  return value;
}

async function reopenWallet(): Promise<WalletState> {
  if (!wallet.isPasskeySupported()) return { status: "unsupported" };
  try {
    const address = await retryRead(wallet.restoreWallet);
    return address
      ? { status: "signed-in", address }
      : { status: "signed-out" };
  } catch {
    return { status: "unavailable" };
  }
}
