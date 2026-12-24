import { type ReactNode, useId } from "react";
import type { ChipRing as Parts } from "@/lib/chip-ring";

const RADIUS = 80;
const WIDTH = 19;
/** How far a share that left stands away from the chip. */
const LIFT = 9;

/** Lighter at the top, like light falling on the chip. */
const TONES = {
  brand: ["var(--color-primary)", "var(--color-action)"],
  waiting: ["var(--color-warning)", "var(--color-warning)"],
  quiet: ["var(--color-faint)", "var(--color-faint)"],
};

/**
 * A chip made of parts that light up, starting at the top. It is a picture: say
 * the same in words beside it.
 */
export function ChipRing({
  parts,
  filled,
  left = 0,
  tone = "brand",
  className = "",
  children,
}: Omit<Parts, "left"> & {
  left?: number;
  tone?: keyof typeof TONES;
  className?: string;
  /** What to show in the middle. */
  children?: ReactNode;
}) {
  const light = useId();
  const [top, bottom] = TONES[tone];

  return (
    <div className={`@container relative aspect-square ${className}`}>
      <svg
        aria-hidden="true"
        viewBox="-100 -100 200 200"
        className="size-full overflow-visible fill-none"
      >
        <linearGradient
          id={light}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="-150"
          x2="0"
          y2="60"
        >
          <stop stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
        {Array.from({ length: parts }, (_, index) => {
          const isLeft = index >= filled && index < filled + left;
          const isFilled = index < filled;
          return (
            <path
              key={index}
              d={arc(index, parts, isLeft ? LIFT : 0)}
              strokeWidth={isLeft ? WIDTH / 3 : WIDTH}
              stroke={isFilled ? `url(#${light})` : undefined}
              className={
                isFilled ? "" : isLeft ? "stroke-text" : "stroke-raised"
              }
            />
          );
        })}
      </svg>
      {children && (
        <div className="absolute inset-[19%] flex flex-col items-center justify-center text-center">
          {children}
        </div>
      )}
    </div>
  );
}

/** One part, moved `lift` straight out from the middle. */
function arc(index: number, parts: number, lift: number): string {
  if (parts === 1) return `M0 ${-RADIUS}a80 80 0 1 1 -0.01 0`;
  const step = (2 * Math.PI) / parts;
  // Thin gaps between many parts, wider ones between few.
  const gap = Math.min(0.09, step * 0.22);
  const middle = step * (index + 0.5);
  const point = (angle: number) =>
    [
      RADIUS * Math.sin(angle) + lift * Math.sin(middle),
      -RADIUS * Math.cos(angle) - lift * Math.cos(middle),
    ]
      .map((value) => value.toFixed(2))
      .join(" ");
  const from = point(step * index + gap / 2);
  const to = point(step * (index + 1) - gap / 2);
  const large = step - gap > Math.PI ? 1 : 0;
  return `M${from}A${RADIUS} ${RADIUS} 0 ${large} 1 ${to}`;
}
