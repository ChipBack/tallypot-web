/** Every icon in the app, drawn on a 24 by 24 grid with one line weight. */
const PATHS = {
  back: "M19.5 12h-15m6.5-6.5L4.5 12l6.5 6.5",
  bell: "M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM12 5V3.2M10 21h4",
  check: "m5 12.5 4.5 4.5L19 7.5",
  circle: "M12 19a7 7 0 1 0 0-14 7 7 0 0 0 0 14z",
  clock: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM12 7.5V12l3 2",
  copy: "M9 9h10.5v10.5H9zM15.5 6V4.5h-11v11H6",
  cross: "m6.5 6.5 11 11m0-11-11 11",
  down: "M12 4v11m-4.5-4.5L12 15l4.5-4.5M5.5 20h13",
  error: "M8.5 3.5h7l5 5v7l-5 5h-7l-5-5v-7zM12 7.8v5M12 16v.1",
  external: "M10 5.5H5.5v13h13V14M14 4.5h5.5V10m0-5.5L11 13",
  eye: "M2.5 12C4.5 8 8 5.8 12 5.8S19.5 8 21.5 12c-2 4-5.5 6.2-9.5 6.2S4.5 16 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  "eye-off":
    "M9.5 6.1c.8-.2 1.6-.3 2.5-.3 4 0 7.5 2.2 9.5 6.2-.7 1.4-1.6 2.6-2.7 3.6M6 7.6C4.6 8.7 3.4 10.2 2.5 12c2 4 5.5 6.2 9.5 6.2 1.5 0 2.9-.3 4.2-.9M4 4l16 16",
  groups:
    "M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 19.5c.4-3.4 3-5.5 6.5-5.5s6.1 2.1 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4m2 3.2c2 .8 3.3 2.6 3.5 5.1",
  home: "M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19zM9.5 20.5V16a2.5 2.5 0 0 1 5 0v4.5",
  info: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM12 11.5V16M12 8v.1",
  leave: "M10 4.5H5.5v15H10M15 8l4 4-4 4m4-4H9.5",
  menu: "M4.5 4.5H10V10H4.5zM14 4.5h5.5V10H14zM4.5 14H10v5.5H4.5zM14 14h5.5v5.5H14z",
  minus: "M6 12h12",
  next: "m9.5 5.5 6.5 6.5-6.5 6.5",
  person:
    "M12 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.5-4 3.5-6 7.5-6s7 2 7.5 6",
  plus: "M12 5v14M5 12h14",
  receipt:
    "M5.5 3.5h13v17l-2.2-1.5-2.1 1.5-2.2-1.5-2.2 1.5-2.1-1.5-2.2 1.5zM9 8.5h6m-6 4h6",
  return: "M9 5 4.5 9.5 9 14m-4.5-4.5h10a5 5 0 0 1 0 10H9",
  star: "m12 4 2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.7L7 19l1.1-5.5L4 9.7 9.6 9z",
  up: "M6.5 17.5 17.5 6.5M8.5 6.5h9v9",
  warning: "M12 4 21.5 19.5h-19zM12 10v4.5M12 17v.1",
} as const;

export type IconName = keyof typeof PATHS;

/** Decoration only: the words beside it, or its button's label, carry the meaning. */
export function Icon({
  name,
  className = "size-6",
}: {
  name: IconName;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`shrink-0 fill-none stroke-current stroke-[1.75] [stroke-linecap:round] [stroke-linejoin:round] ${className}`}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
