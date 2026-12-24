"use client";

import { useEffect, useRef } from "react";
import { Mark } from "../ui/mark";
import { playSplash } from "./play";

/**
 * Covers the app for up to three seconds while it loads underneath. `gate.ts`
 * decides whether it shows. It is only decoration, so screen readers and the
 * keyboard go to the app itself.
 */
export function Splash() {
  const splash = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!splash.current || !stage.current) return;
    return playSplash(splash.current, stage.current);
  }, []);

  return (
    <div ref={splash} aria-hidden="true" className="splash">
      <div className="splash-light" />
      <div className="splash-halo" />
      <div ref={stage} className="splash-stage" />
      <Mark className="splash-mark" />
      <p className="splash-word">ChipBack</p>
    </div>
  );
}
