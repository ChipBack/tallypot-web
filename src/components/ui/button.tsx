import Link from "next/link";
import type { ComponentProps } from "react";

const VARIANTS = {
  primary:
    "bg-primary text-on-primary hover:bg-primary-hover disabled:hover:bg-primary",
  secondary:
    "border border-control bg-surface text-text hover:bg-background disabled:hover:bg-surface",
};

interface Variant {
  variant?: keyof typeof VARIANTS;
}

const look = (variant: keyof typeof VARIANTS) =>
  `min-h-12 cursor-pointer rounded-control px-5 py-3 text-base font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]}`;

export function Button({
  variant = "primary",
  type = "button",
  className = "",
  ...props
}: ComponentProps<"button"> & Variant) {
  return (
    <button
      type={type}
      className={`${look(variant)} ${className}`}
      {...props}
    />
  );
}

/** A link to another page that looks like a button. */
export function ButtonLink({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<typeof Link> & Variant) {
  return (
    <Link
      className={`block text-center ${look(variant)} ${className}`}
      {...props}
    />
  );
}
