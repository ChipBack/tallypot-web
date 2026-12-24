/// <reference lib="webworker" />
// Draws the splash away from the page's own thread, so that the app can load and
// answer taps at full speed however long the graphics take. The page ends it by
// terminating this worker, which frees everything it used.
import { DURATION, WORD_AT } from "./motion";
import { createScene, type View } from "./scene";

export type ToWorker =
  | { type: "prepare"; canvas: OffscreenCanvas; view: View }
  | { type: "play" };

export type FromWorker =
  /** The first picture is ready. Times are in milliseconds from "play". */
  | { type: "ready"; wordAt: number; duration: number }
  | { type: "unavailable" };

/** Slower than this, and we draw less. */
const SLOW_FRAME_MS = 30;

let play: (() => void) | undefined;

self.onmessage = ({ data }: MessageEvent<ToWorker>) => {
  if (data.type === "play") play?.();
  else {
    prepare(data.canvas, data.view).catch(() => send({ type: "unavailable" }));
  }
};

async function prepare(canvas: OffscreenCanvas, view: View) {
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    // Drawing 3D without a graphics chip would only slow the device down.
    failIfMajorPerformanceCaveat: true,
  });
  if (!context) return send({ type: "unavailable" });
  const scene = await createScene(canvas, context, view);

  play = () => {
    const start = performance.now();
    let frames = 0;
    const next = () => {
      const passed = performance.now() - start;
      frames += 1;
      if (frames === 8 && passed / frames > SLOW_FRAME_MS) scene.simplify();
      scene.draw(passed / 1000);
      requestAnimationFrame(next);
    };
    next();
  };
  send({ type: "ready", wordAt: WORD_AT * 1000, duration: DURATION * 1000 });
}

function send(message: FromWorker) {
  self.postMessage(message);
}
