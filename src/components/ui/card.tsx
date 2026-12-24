import type { ComponentProps } from "react";

export function Card({ className = "", ...props }: ComponentProps<"section">) {
  return (
    <section
      className={`glass rounded-card p-5 sm:p-7 ${className}`}
      {...props}
    />
  );
}
