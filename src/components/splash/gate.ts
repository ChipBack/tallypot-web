/**
 * Shows the splash if somebody opens the app at its start page. Whoever follows a
 * link to a collection or a payout alert goes straight there, because time can matter.
 */
export function openSplash(): void {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!calm && location.pathname === "/") {
    document.documentElement.dataset.splash = "still";
  }
}

/**
 * Runs before the first paint, so the app never flashes before the splash. The
 * function becomes text here, so it cannot use anything from outside itself.
 */
export const SPLASH_GATE = `(${openSplash.toString()})();
document.head.append(Object.assign(document.createElement("script"), { src: "/splash.js" }));`;
