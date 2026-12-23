import Link from "next/link";
import type { ComponentProps } from "react";

/** A link that looks like the main button. */
export function ButtonLink({ className = "", ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      className={`flex min-h-12 w-full items-center justify-center rounded-control bg-primary px-5 py-3 font-semibold text-on-primary transition-colors hover:bg-primary-hover ${className}`}
      {...props}
    />
  );
}
