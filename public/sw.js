// Shows payout alerts. It does nothing else: no caching and no offline pages.

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("push", (event) => {
  event.waitUntil(show(readAlert(event.data)));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(open(event.notification.data?.url));
});

/** Always gives something to show, because phones block apps that show nothing. */
function readAlert(data) {
  let alert;
  try {
    alert = data?.json();
  } catch {
    // Not JSON, so the words below are all we can say.
  }
  return {
    title: alert?.title || "ChipBack",
    body: alert?.body || "There is news about a payout. Tap to open ChipBack.",
    tag: alert?.tag,
    url: alert?.url,
  };
}

function show({ title, body, tag, url }) {
  return self.registration.showNotification(title, {
    body,
    tag,
    icon: "/icon-192.png",
    badge: "/badge-96.png",
    data: { url },
  });
}

/** Goes to the tab that already shows this page, or opens a new one. */
async function open(link) {
  const url = ownPage(link);
  const tabs = await self.clients.matchAll({
    type: "window",
    includeUncontrolled: true,
  });
  // The part after "?" only says which payout the alert was about.
  const tab = tabs.find(
    (client) => new URL(client.url).pathname === url.pathname,
  );
  return tab ? tab.focus() : self.clients.openWindow(url.href);
}

/** An alert may only open our own pages. Anything else opens the first page. */
function ownPage(link) {
  const home = new URL("/", self.location.origin);
  if (typeof link !== "string" || !URL.canParse(link, home)) return home;
  const url = new URL(link, home);
  return url.origin === home.origin ? url : home;
}
