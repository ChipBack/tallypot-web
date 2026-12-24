import type { ComponentProps, ReactNode } from "react";

/** One radio button or checkbox of a group, with a large area to tap. */
export function Choice({
  children,
  ...props
}: ComponentProps<"input"> & {
  type: "radio" | "checkbox";
  children: ReactNode;
}) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-control border border-control bg-background px-4 py-3 has-checked:border-primary has-checked:bg-primary-soft">
      <input className="size-5 shrink-0 accent-primary" {...props} />
      <span className="min-w-0">{children}</span>
    </label>
  );
}
