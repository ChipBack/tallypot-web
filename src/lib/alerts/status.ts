import { type SavedAlerts, savedAlerts } from "./saved";

export type AlertsStatus =
  | {
      state:
        | "unsupported"
        /** An iPhone or iPad, which only allows alerts from the Home Screen. */
        | "needs-home-screen"
        /** On the Home Screen of an iPhone that is too old. */
        | "needs-update"
        | "blocked"
        | "off"
        | "on"
        /** They were on for this wallet, but the browser or server dropped them. */
        | "stopped";
    }
  | { state: "other-wallet"; address: string };

export interface DeviceFacts {
  canPush: boolean;
  isApplePhone: boolean;
  isOnHomeScreen: boolean;
  permission: NotificationPermission;
  /** The browser's subscription, if it has one. */
  endpoint: string | undefined;
  saved: SavedAlerts | undefined;
}

export function alertsStatus(
  facts: DeviceFacts,
  wallet: string | undefined,
): AlertsStatus {
  const { canPush, isApplePhone, isOnHomeScreen, permission, saved } = facts;
  if (!canPush) {
    if (!isApplePhone) return { state: "unsupported" };
    return { state: isOnHomeScreen ? "needs-update" : "needs-home-screen" };
  }
  if (permission === "denied") return { state: "blocked" };
  if (!saved) return { state: "off" };

  const works = facts.endpoint === saved.endpoint;
  if (saved.address === wallet) return { state: works ? "on" : "stopped" };
  return works
    ? { state: "other-wallet", address: saved.address }
    : { state: "off" };
}

export async function readAlertsStatus(
  wallet: string | undefined,
): Promise<AlertsStatus> {
  const canPush =
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window;
  try {
    return alertsStatus(
      {
        canPush,
        isApplePhone: isApplePhone(navigator),
        isOnHomeScreen: window.matchMedia("(display-mode: standalone)").matches,
        permission: canPush ? Notification.permission : "default",
        endpoint: canPush ? (await currentSubscription())?.endpoint : undefined,
        saved: savedAlerts(),
      },
      wallet,
    );
  } catch {
    return { state: "unsupported" }; // Some private windows refuse all of this.
  }
}

export async function currentSubscription(): Promise<
  PushSubscription | undefined
> {
  const registration = await navigator.serviceWorker.getRegistration("/");
  return (await registration?.pushManager.getSubscription()) ?? undefined;
}

/** An iPad says it is a Mac, but no Mac has a touch screen. */
export function isApplePhone({
  userAgent,
  maxTouchPoints,
}: Pick<Navigator, "userAgent" | "maxTouchPoints">): boolean {
  return (
    /iPhone|iPad|iPod/.test(userAgent) ||
    (userAgent.includes("Macintosh") && maxTouchPoints > 1)
  );
}
