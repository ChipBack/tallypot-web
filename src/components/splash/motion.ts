import { CHIP_HEIGHT } from "./chip";

/** When things happen, in seconds. */
export const CHIPS = 6;
const FALL = 0.4;
const BETWEEN = 0.085;
const LIFT_AT = FALL + BETWEEN * (CHIPS - 1) + 0.12;
const LANDED_AT = LIFT_AT + 1.05;
export const WORD_AT = LANDED_AT - 0.3;
export const DURATION = LANDED_AT + 0.4;

/** Where the last chip ends, far enough above the others to leave them behind. */
export const TOP = 9;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
/** How far along `time` is between two moments, from 0 to 1. */
const part = (time: number, from: number, to: number) =>
  clamp((time - from) / (to - from));
const inOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const out = (t: number) => 1 - (1 - t) ** 3;
/** Goes a little too far, then settles. */
const settle = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** A chip that falls onto the pile, with one small bounce. */
export function falling(index: number, time: number) {
  const rest = CHIP_HEIGHT * (index + 0.5);
  const since = time - index * BETWEEN;
  const after = Math.max(0, since - FALL);
  const drop = 6.5 * (1 - clamp(since / FALL) ** 2);
  const ring = Math.exp(-after * 13);
  return {
    height: rest + drop + Math.abs(Math.sin(after * 17)) * 0.16 * ring,
    tilt: 0.1 * Math.sin(after * 26 + index) * ring * (after > 0 ? 1 : 0),
    // The white shares wind around the pile like a staircase.
    turn: index * 0.62 - 1.1 + (drop / 6.5) * 1.6,
  };
}

/** The last chip: it leaves the pile, swings around and stops facing us. */
export function flying(time: number) {
  const t = inOut(part(time, LIFT_AT, LANDED_AT));
  const swing = Math.sin(Math.PI * t);
  return {
    t,
    x: swing * 0.7,
    y: mix(CHIP_HEIGHT * (CHIPS - 0.5), TOP, t),
    z: swing * 1.4,
    /** From lying flat to facing us, then a full turn on top of that. */
    pitch: mix(-Math.PI / 2, 0, out(t)),
    yaw: -2 * Math.PI * t,
  };
}

/** How far the white share is out of the last chip. It ends like in the mark. */
export function shareOut(time: number): number {
  const away = inOut(part(time, LIFT_AT + 0.3, LIFT_AT + 0.75));
  const back = settle(part(time, LIFT_AT + 0.75, LANDED_AT + 0.2));
  return mix(0, 1.05, away) - mix(0, 1.05 - 0.24, back);
}

/** The camera starts close to the pile, then follows the last chip up. */
export function camera(time: number) {
  const t = inOut(part(time, LIFT_AT + 0.05, LANDED_AT));
  return {
    lookAt: mix(0.95 + 0.12 * part(time, 0, LIFT_AT), TOP, t),
    /** Compared with the distance at the end. */
    distance: mix(0.74 - 0.05 * out(part(time, 0, LIFT_AT)), 1, t),
    /** How far above the horizon it stands. */
    angle: mix(0.36, 0, t),
  };
}
