import type { ComponentProps } from "react";

const VARIANTS = {
  primary:
    "bg-primary text-on-primary hover:bg-primary-hover disabled:hover:bg-primary",
  secondary:
    "border border-control bg-surface text-text hover:bg-background disabled:hover:bg-surface",
};

type ButtonProps = ComponentProps<"button"> & {
  variant?: keyof typeof VARIANTS;
};

export function Button({
  variant = "primary",
  type = "button",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`min-h-12 cursor-pointer rounded-control px-5 py-3 text-base font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
