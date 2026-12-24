import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../config", () => ({
  config: { backendUrl: "https://backend.example", contractId: "CONTRACT" },
}));

const { keepAlertsOn, turnOffAlerts, turnOnAlerts } = await import("./device");
const { savedAlerts, saveAlerts } = await import("./saved");

/** The browser's side: at most one subscription, with a new address each time. */
class TestBrowser {
  subscription: { endpoint: string; unsubscribe: () => Promise<boolean> } | null =
    null;
  made = 0;
  keys: string[] = [];
  answer: NotificationPermission = "granted";
  offline = false;

  pushManager = {
    getSubscription: async () => this.subscription,
    subscribe: async ({ applicationServerKey }: { applicationServerKey: string }) => {
      if (this.offline) throw new DOMException("No push service", "AbortError");
      this.keys.push(applicationServerKey);
      this.subscription = {
        endpoint: `https://push/${(this.made += 1)}`,
        unsubscribe: async () => {
          if (this.offline) throw new DOMException("Offline", "NetworkError");
          this.subscription = null;
          return true;
        },
      };
      return this.subscription;
    },
  };
}

/** The backend's side: which wallet each device is saved for. */
class TestBackend {
  key = "key-1";
  devices = new Map<string, string>();
  /** Answers every request to a path with this status instead. */
  fail: Record<string, number> = {};
  calls: string[] = [];

  fetch = async (url: string, { body }: RequestInit = {}) => {
    const path = new URL(url).pathname.replace("/notifications/", "");
    this.calls.push(path);
    const status = this.fail[path];
    if (status === 0) throw new TypeError("Failed to fetch");
    if (status) return Response.json({}, { status });
    if (path === "key") return Response.json({ publicKey: this.key });
    const { address, subscription } = JSON.parse(String(body));
    if (path === "subscribe") this.devices.set(subscription.endpoint, address);
    else this.devices.delete(subscription.endpoint);
    return new Response(null, { status: 204 });
  };
}

let browser: TestBrowser;
let backend: TestBackend;

beforeEach(() => {
  browser = new TestBrowser();
  backend = new TestBackend();
  const store = new Map<string, string>();
  const Notification = {
    permission: "default",
    requestPermission: async () => (Notification.permission = browser.answer),
  };
  vi.stubGlobal("window", { PushManager: {}, Notification });
  vi.stubGlobal("Notification", Notification);
  vi.stubGlobal("navigator", {
    serviceWorker: {
      register: async () => browser,
      ready: Promise.resolve(browser),
      getRegistration: async () => browser,
    },
  });
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  });
  vi.stubGlobal("fetch", backend.fetch);
});
afterEach(() => vi.unstubAllGlobals());

const devices = () => Object.fromEntries(backend.devices);

describe("turnOnAlerts", () => {
  it("subscribes with the server's key and remembers the wallet", async () => {
    await turnOnAlerts("CMIA");
    expect(browser.keys).toEqual(["key-1"]);
    expect(devices()).toEqual({ "https://push/1": "CMIA" });
    expect(savedAlerts()).toEqual({
      address: "CMIA",
      endpoint: "https://push/1",
      key: "key-1",
    });
  });

  it("keeps the same subscription when it is already on", async () => {
    await turnOnAlerts("CMIA");
    await turnOnAlerts("CMIA");
    expect(devices()).toEqual({ "https://push/1": "CMIA" });
  });

  it("asks before anything else, and stops if the answer is no", async () => {
    browser.answer = "default";
    await expect(turnOnAlerts("CMIA")).rejects.toThrow("still off");
    browser.answer = "denied"; // The status explains this one.
    await turnOnAlerts("CMIA");
    expect(backend.calls).toEqual([]);
  });

  it.each([
    [409, "10 devices"],
    [400, "this browser"],
    [429, "Wait a minute"],
    [503, "cannot reach our alerts service"],
    [0, "cannot reach our alerts service"],
  ])("leaves nothing behind when the backend answers %i", async (status, words) => {
    backend.fail.subscribe = status;
    await expect(turnOnAlerts("CMIA")).rejects.toThrow(words);
    expect(browser.subscription).toBeNull();
    expect(savedAlerts()).toBeUndefined();
  });

  it.each([503, 0])("does not subscribe without a key (%i)", async (status) => {
    backend.fail.key = status;
    await expect(turnOnAlerts("CMIA")).rejects.toThrow("cannot reach");
    expect(browser.made).toBe(0);
  });

  it("explains a browser without a push service", async () => {
    browser.offline = true;
    await expect(turnOnAlerts("CMIA")).rejects.toThrow("notification service");
  });

  it("moves the device to another wallet, and never alerts both", async () => {
    await turnOnAlerts("CMIA");
    await turnOnAlerts("CMAX");
    expect(devices()).toEqual({ "https://push/2": "CMAX" });
    expect(savedAlerts()?.address).toBe("CMAX");
  });
});

describe("keepAlertsOn", () => {
  it("subscribes again after the server's key changed", async () => {
    await turnOnAlerts("CMIA");
    backend.key = "key-2";
    await keepAlertsOn("CMIA");
    expect(browser.keys).toEqual(["key-1", "key-2"]);
    expect(devices()).toEqual({ "https://push/2": "CMIA" });
  });

  it("subscribes again after the browser dropped the subscription", async () => {
    await turnOnAlerts("CMIA");
    browser.subscription = null;
    await keepAlertsOn("CMIA");
    expect(savedAlerts()?.endpoint).toBe("https://push/2");
    // The old one must not keep a place on the wallet's list of 10.
    expect(devices()).toEqual({ "https://push/2": "CMIA" });
  });

  it("adds the device again after the server lost it", async () => {
    await turnOnAlerts("CMIA");
    backend.devices.clear();
    await keepAlertsOn("CMIA");
    expect(devices()).toEqual({ "https://push/1": "CMIA" });
  });

  it("changes nothing while the backend is down", async () => {
    await turnOnAlerts("CMIA");
    for (const path of ["key", "subscribe"]) {
      backend.fail = { [path]: 503 };
      await keepAlertsOn("CMIA");
      expect(browser.subscription?.endpoint).toBe(savedAlerts()?.endpoint);
    }
  });

  it("lets the status show it if the server lost the device and has no room", async () => {
    await turnOnAlerts("CMIA");
    backend.fail.subscribe = 409;
    await keepAlertsOn("CMIA");
    expect(browser.subscription).toBeNull();
    expect(savedAlerts()?.address).toBe("CMIA");
  });

  it("never turns alerts on for a wallet that did not ask", async () => {
    await keepAlertsOn("CMIA");
    await turnOnAlerts("CMIA");
    backend.calls = [];
    await keepAlertsOn("CMAX");
    expect(backend.calls).toEqual([]);
  });
});

describe("turnOffAlerts", () => {
  it("stops them on both sides", async () => {
    await turnOnAlerts("CMIA");
    await turnOffAlerts();
    expect(browser.subscription).toBeNull();
    expect(devices()).toEqual({});
    expect(savedAlerts()).toBeUndefined();
  });

  it("needs only the browser", async () => {
    await turnOnAlerts("CMIA");
    backend.fail.unsubscribe = 0;
    await turnOffAlerts();
    expect(browser.subscription).toBeNull();
    expect(savedAlerts()).toBeUndefined();
  });

  it("says so if alerts could still come", async () => {
    await turnOnAlerts("CMIA");
    browser.offline = true;
    backend.fail.unsubscribe = 0;
    await expect(turnOffAlerts()).rejects.toThrow("could not turn off");
    expect(savedAlerts()?.address).toBe("CMIA");
  });

  it("does nothing in a browser without push", async () => {
    vi.stubGlobal("window", {});
    await turnOffAlerts();
    expect(backend.calls).toEqual([]);
  });

  it("wins over turning on that has not finished", async () => {
    const askForKey = vi.fn(
      (_url: string, { signal }: RequestInit) =>
        new Promise((_, reject) => {
          signal?.addEventListener("abort", () => reject(signal.reason));
        }),
    );
    vi.stubGlobal("fetch", askForKey);
    const turningOn = turnOnAlerts("CMIA");
    turningOn.catch(() => {}); // Checked below.
    await vi.waitFor(() => expect(askForKey).toHaveBeenCalled());

    await turnOffAlerts();
    await expect(turningOn).rejects.toThrow();
    expect(browser.subscription).toBeNull();
    expect(savedAlerts()).toBeUndefined();
  });
});

describe("savedAlerts", () => {
  it("ignores damaged values", () => {
    saveAlerts({ address: "CMIA", endpoint: "e", key: "k" });
    vi.stubGlobal("localStorage", { getItem: () => "{oops" });
    expect(savedAlerts()).toBeUndefined();
    vi.stubGlobal("localStorage", { getItem: () => "[1]" });
    expect(savedAlerts()).toBeUndefined();
  });
});
