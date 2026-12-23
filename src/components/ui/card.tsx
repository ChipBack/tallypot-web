import type { ComponentProps } from "react";

export function Card({ className = "", ...props }: ComponentProps<"section">) {
  return (
    <section
      className={`rounded-card border border-border bg-surface p-5 sm:p-7 ${className}`}
      {...props}
    />
  );
}
