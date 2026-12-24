import type { ComponentProps, ReactNode } from "react";

/** One choice in a group of radio buttons, with a large area to tap. */
export function RadioChoice({
  children,
  ...props
}: Omit<ComponentProps<"input">, "type"> & { children: ReactNode }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-control border border-control bg-background px-4 py-3 has-checked:border-primary has-checked:bg-primary-soft">
      <input
        type="radio"
        className="size-5 shrink-0 accent-primary"
        {...props}
      />
      <span className="min-w-0">{children}</span>
    </label>
  );
}
