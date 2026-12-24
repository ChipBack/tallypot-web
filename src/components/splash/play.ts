// Runs as a file of its own, `/splash.js`, so it does not wait for the app to load.
import { openSplash } from "./gate";
import type { FromWorker, ToWorker } from "./worker";

/**
 * These three are also in `splash.css`. Until the first, there is only light. If the
 * scene is not ready by then, the still takes its place, for as long as the second.
 * A first visit on a phone has to download the scene, which can take a few seconds.
 */
const LATEST_START_MS = 5_000;
const STILL_MS = 1_000;
const LEAVE_MS = 350;
/** A phone keeps the app open for days. After this long away, it is a new visit. */
const AWAY_MS = 5 * 60_000;

/** Plays the splash now, and again when somebody comes back to the start page. */
function startSplash(): void {
  playSplash();
  let leftAt = Infinity;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      leftAt = Date.now();
    } else if (Date.now() - leftAt > AWAY_MS) {
      openSplash();
      playSplash();
    }
  });
}

/** Plays the splash if `gate.ts` has shown it, and removes every trace of it. */
function playSplash(): void {
  const root = document.documentElement;
  const splash = document.querySelector<HTMLElement>(".splash");
  if (!splash || !root.dataset.splash) return;

  const listening = new AbortController();
  const canvas = document.createElement("canvas");
  const worker = drawOn(canvas, splash);
  let isReady = false;
  let timer = setTimeout(
    end,
    LATEST_START_MS + STILL_MS + LEAVE_MS - shownFor(splash),
  );
  if (!worker) showStill();
  worker?.addEventListener("error", showStill);

  function end() {
    listening.abort();
    // A scene that is still loading may finish, so that the next visit has it cached.
    if (isReady) worker?.terminate();
    else worker?.addEventListener("message", () => worker.terminate());
    canvas.remove();
    splash?.removeAttribute("style");
    delete root.dataset.splash;
  }

  /** There will be no scene, so nobody has to wait for it. */
  function showStill() {
    const waited = shownFor(splash!);
    if (root.dataset.splash !== "still" || waited > LATEST_START_MS) return;
    splash?.style.setProperty("--still-at", `${waited}ms`);
    clearTimeout(timer);
    timer = setTimeout(end, STILL_MS + LEAVE_MS);
  }

  function leave() {
    if (root.dataset.splash === "leaving") return;
    root.dataset.splash = "leaving";
    clearTimeout(timer);
    timer = setTimeout(end, LEAVE_MS);
  }

  function skip(event: Event) {
    // The first key is for the splash, not for a button hidden behind it.
    if (event instanceof KeyboardEvent && ["Enter", " "].includes(event.key)) {
      event.preventDefault();
    }
    leave();
  }
  for (const type of ["pointerdown", "keydown", "wheel"]) {
    window.addEventListener(type, skip, {
      capture: true,
      signal: listening.signal,
    });
  }

  worker?.addEventListener("message", ({ data }: MessageEvent<FromWorker>) => {
    isReady = true;
    if (data.type === "unavailable") return showStill();
    if (root.dataset.splash !== "still") return;
    const waited = shownFor(splash);
    if (waited > LATEST_START_MS) return;
    const { wordAt, duration } = data;
    // The words' animation has been waiting since the splash appeared.
    splash.style.setProperty("--word-delay", `${waited + wordAt}ms`);
    splash.querySelector(".splash-stage")?.append(canvas);
    root.dataset.splash = "scene";
    send(worker, { type: "play" });
    clearTimeout(timer);
    timer = setTimeout(leave, duration);
  });
}

/** Starts the 3D scene, or returns nothing if this browser cannot draw it so. */
function drawOn(
  canvas: HTMLCanvasElement,
  splash: HTMLElement,
): Worker | undefined {
  if (!("transferControlToOffscreen" in canvas)) return undefined;
  if (shownFor(splash) > LATEST_START_MS) return undefined;
  const worker = new Worker("/splash-worker.js");
  const offscreen = canvas.transferControlToOffscreen();
  const view = {
    width: splash.clientWidth,
    height: splash.clientHeight,
    density: window.devicePixelRatio,
  };
  send(worker, { type: "prepare", canvas: offscreen, view }, [offscreen]);
  return worker;
}

function send(
  worker: Worker,
  message: ToWorker,
  transfer: Transferable[] = [],
) {
  worker.postMessage(message, transfer);
}

/** How long people have been looking at it. Its own animation starts with it. */
function shownFor(splash: HTMLElement): number {
  return Number(splash.getAnimations()[0]?.currentTime ?? 0);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", startSplash);
} else {
  startSplash();
}
