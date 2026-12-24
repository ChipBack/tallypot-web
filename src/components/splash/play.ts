import type { Ready, ToWorker } from "./worker";

/** The most that anyone waits, from when the splash appears until it is gone. */
const LONGEST_MS = 3_100;
/**
 * These three are also in `splash.css`. Until the first, there is only light. If the
 * scene is not ready by then, the still takes its place, and leaves at the second.
 */
const LATEST_START_MS = 1_300;
const STILL_MS = 2_600;
const LEAVE_MS = 350;

/** Plays the splash if `gate.ts` has shown it. Returns a way to stop everything. */
export function playSplash(
  splash: HTMLElement,
  stage: HTMLElement,
): (() => void) | undefined {
  const root = document.documentElement;
  if (!root.dataset.splash) return undefined;

  const listening = new AbortController();
  const canvas = document.createElement("canvas");
  const worker = drawOn(canvas, splash);
  let timer = setTimeout(end, STILL_MS + LEAVE_MS - shownFor(splash));

  function stop() {
    listening.abort();
    clearTimeout(timer);
    worker?.terminate();
    canvas.remove();
  }

  function end() {
    stop();
    delete root.dataset.splash;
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

  worker?.addEventListener("message", ({ data }: MessageEvent<Ready>) => {
    if (root.dataset.splash !== "still") return;
    const waited = shownFor(splash);
    if (waited > LATEST_START_MS) return worker.terminate();
    // A scene that starts late skips its first moments, so that it still ends in time.
    const { wordAt, duration } = data;
    const from = Math.max(0, waited + duration + LEAVE_MS - LONGEST_MS);
    // The words' animation has been waiting since the splash appeared.
    splash.style.setProperty("--word-delay", `${waited + wordAt - from}ms`);
    stage.append(canvas);
    root.dataset.splash = "scene";
    send(worker, { type: "play", from });
    clearTimeout(timer);
    timer = setTimeout(leave, duration - from);
  });
  return stop;
}

/** Starts the 3D scene, or returns nothing if this browser cannot draw it so. */
function drawOn(
  canvas: HTMLCanvasElement,
  splash: HTMLElement,
): Worker | undefined {
  if (!("transferControlToOffscreen" in canvas)) return undefined;
  if (shownFor(splash) > LATEST_START_MS) return undefined;
  const worker = new Worker(new URL("./worker.ts", import.meta.url), {
    type: "module",
  });
  const offscreen = canvas.transferControlToOffscreen();
  const view = {
    width: splash.clientWidth,
    height: splash.clientHeight,
    density: window.devicePixelRatio,
  };
  send(worker, { type: "prepare", canvas: offscreen, view }, [offscreen]);
  return worker;
}

function send(worker: Worker, message: ToWorker, transfer: Transferable[] = []) {
  worker.postMessage(message, transfer);
}

/** How long people have been looking at it. Its own animation starts with it. */
function shownFor(splash: HTMLElement): number {
  return Number(splash.getAnimations()[0]?.currentTime ?? 0);
}
