import { Mark } from "../ui/mark";

/**
 * Covers the app for about three seconds while it loads underneath. `gate.ts` decides
 * whether it shows and `play.ts` brings it to life, both without React. It is only
 * decoration, so screen readers and the keyboard go to the app itself.
 */
export function Splash() {
  return (
    <div aria-hidden="true" className="splash" suppressHydrationWarning>
      <div className="splash-light" />
      <div className="splash-halo" />
      {/* Tells React to leave alone what `play.ts` puts in here. */}
      <div className="splash-stage" dangerouslySetInnerHTML={{ __html: "" }} />
      <Mark className="splash-mark" />
      <p className="splash-word">ChipBack</p>
    </div>
  );
}
