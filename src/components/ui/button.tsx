import Link from "next/link";
import type { ComponentProps } from "react";

const VARIANTS = {
  primary: "action not-disabled:hover:brightness-110",
  secondary:
    "border border-border bg-raised text-text not-disabled:hover:bg-raised-hover",
};

interface Variant {
  variant?: keyof typeof VARIANTS;
}

const look = (variant: keyof typeof VARIANTS) =>
  `min-h-12 cursor-pointer rounded-full px-5 py-3 text-base font-semibold transition active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transform-none ${VARIANTS[variant]}`;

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
