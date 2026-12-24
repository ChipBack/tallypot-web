"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  keepAlertsOn,
  turnOffAlerts,
  turnOnAlerts,
} from "@/lib/alerts/device";
import { type AlertsStatus, readAlertsStatus } from "@/lib/alerts/status";
import { useWallet } from "../wallet-provider";

interface AlertsContextValue {
  /** Missing until we have looked. */
  status: AlertsStatus | undefined;
  /** Whether this device gets alerts for any wallet, open or not. */
  receiving: boolean;
  turnOn: (address: string) => Promise<void>;
  turnOff: () => Promise<void>;
}

const AlertsContext = createContext<AlertsContextValue | undefined>(undefined);

export function AlertsProvider({ children }: { children: ReactNode }) {
  const { wallet } = useWallet();
  const address = wallet.status === "signed-in" ? wallet.address : undefined;
  const loading = wallet.status === "loading";
  const [found, setFound] = useState<{
    address: string | undefined;
    status: AlertsStatus;
  }>();

  const open = useRef(address);
  const look = useCallback(
    () =>
      readAlertsStatus(address).then((status) => {
        // A slow answer must not replace the answer for the wallet open now.
        if (open.current === address) setFound({ address, status });
      }),
    [address],
  );

  useEffect(() => {
    open.current = address;
    void look();
    if (address) void keepAlertsOn(address).then(look);

    // They may have been to the settings, or signed out in another tab.
    const onVisible = () => {
      if (!document.hidden) void look();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [address, look]);

  // What we found for the last wallet says nothing about this one.
  const status =
    !loading && found?.address === address ? found?.status : undefined;

  return (
    <AlertsContext
      value={{
        status,
        receiving: status?.state === "on" || status?.state === "other-wallet",
        turnOn: (owner) => turnOnAlerts(owner).finally(look),
        turnOff: () => turnOffAlerts().finally(look),
      }}
    >
      {children}
    </AlertsContext>
  );
}

export function useAlerts(): AlertsContextValue {
  const value = useContext(AlertsContext);
  if (!value) throw new Error("useAlerts needs an AlertsProvider above it");
  return value;
}
