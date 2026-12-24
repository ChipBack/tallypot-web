/**
 * Runs before the first paint, so the app never flashes before the splash. It
 * shows only when somebody opens the app at its start page. Whoever follows a link
 * to a collection or a payout alert goes straight there, because time can matter,
 * and does not get a splash later in that session either.
 */
export const SPLASH_GATE = `try {
  const seen = sessionStorage.getItem("chipback:splash");
  sessionStorage.setItem("chipback:splash", "seen");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!seen && !calm && location.pathname === "/") {
    document.documentElement.dataset.splash = "still";
  }
} catch {}`;
