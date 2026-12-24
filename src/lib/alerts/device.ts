import { WAKE_TIMEOUT_MS } from "../backend";
import { UserError } from "../errors";
import {
  addDevice,
  fetchAlertsKey,
  RefusedError,
  removeDevice,
} from "./backend";
import { forgetAlerts, saveAlerts, savedAlerts } from "./saved";
import { currentSubscription } from "./status";

/** Call it from a tap: browsers only ask for permission then. */
export async function turnOnAlerts(address: string): Promise<void> {
  // This has to come first. After any other wait, Safari forgets the tap.
  const permission = await Notification.requestPermission();
  if (permission === "denied") return; // The new status explains what to do.
  if (permission === "default") {
    throw new UserError(
      "Alerts are still off, because you did not allow notifications.",
    );
  }
  await oneAtATime((signal) => connect(address, signal));
}

/**
 * Repairs alerts that were on for this wallet, without asking anything. The
 * browser can replace a subscription, and the server can lose it or change its
 * key. If this fails, the status shows whether alerts still work.
 */
export async function keepAlertsOn(address: string): Promise<void> {
  if (savedAlerts()?.address !== address) return;
  if (!("Notification" in window) || Notification.permission !== "granted") {
    return;
  }
  await oneAtATime((signal) => connect(address, signal)).catch(() => {});
}

/** Stops all alerts on this device, whichever wallet they are for. */
export async function turnOffAlerts(): Promise<void> {
  if (!("serviceWorker" in navigator && "PushManager" in window)) return;
  await oneAtATime(async () => {
    const subscription = await currentSubscription();
    if (subscription && !(await drop(subscription))) {
      throw new UserError(
        "We could not turn off alerts on this device. Check your connection and try again.",
      );
    }
    forgetAlerts();
  });
}

/** Makes this device get alerts for this wallet, and for no other. */
async function connect(address: string, signal: AbortSignal): Promise<void> {
  const key = await fetchAlertsKey(signal);
  const saved = savedAlerts();
  let subscription = await currentSubscription();

  // The browser replaced this one, so free its place on the wallet's list.
  if (saved && saved.endpoint !== subscription?.endpoint) {
    void removeDevice(saved.endpoint);
  }

  const canKeep =
    saved?.address === address &&
    saved.key === key &&
    saved.endpoint === subscription?.endpoint;
  if (subscription && !canKeep) {
    await drop(subscription);
    subscription = undefined;
    if (saved?.address !== address) forgetAlerts();
  }

  const isNew = subscription === undefined;
  subscription ??= await subscribe(key, signal);
  try {
    await addDevice(address, subscription, signal);
    saveAlerts({ address, endpoint: subscription.endpoint, key });
  } catch (error) {
    // Otherwise the browser would hold a subscription that gets no alerts, or
    // that the backend saved although its answer was lost.
    if (isNew || error instanceof RefusedError) await drop(subscription);
    throw error;
  }
}

async function subscribe(
  key: string,
  signal: AbortSignal,
): Promise<PushSubscription> {
  const stopped = new Promise<never>((_, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason));
  });
  async function start() {
    await navigator.serviceWorker.register("/sw.js");
    const { pushManager } = await navigator.serviceWorker.ready;
    return pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: key,
    });
  }
  try {
    return await Promise.race([start(), stopped]);
  } catch {
    throw new UserError(
      "Your browser could not connect to its notification service, so alerts are not on. Check your connection and try again. If it keeps failing, notifications may be turned off in your browser's settings.",
    );
  }
}

/**
 * Ends a subscription. Either side is enough: once the browser ends it, nothing
 * can arrive, and the backend removes the device when it next tries to send.
 */
async function drop(subscription: PushSubscription): Promise<boolean> {
  const removed = removeDevice(subscription.endpoint);
  const ended = await subscription.unsubscribe().then(
    () => true,
    () => false,
  );
  return ended || removed;
}

let running: { stop: AbortController; done: Promise<unknown> } | undefined;

/** The newest request wins. It first stops the one before and lets it clean up. */
async function oneAtATime(
  work: (signal: AbortSignal) => Promise<void>,
): Promise<void> {
  const previous = running;
  const stop = new AbortController();
  async function start() {
    previous?.stop.abort();
    await previous?.done.catch(() => {});
    const timer = setTimeout(() => stop.abort(), WAKE_TIMEOUT_MS);
    try {
      stop.signal.throwIfAborted();
      await work(stop.signal);
    } finally {
      clearTimeout(timer);
    }
  }
  const done = start();
  running = { stop, done };
  await done;
}
