import Link from "next/link";
import type { ComponentProps } from "react";
import { Icon, type IconName } from "./icon";

const LOOK =
  "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition hover:bg-raised-hover hover:brightness-125";

interface IconProps {
  icon: IconName;
  /** What it does, for screen readers and as a tooltip. */
  label: string;
}

/** A round button with only an icon. */
export function IconButton({
  icon,
  label,
  className = "",
  ...props
}: Omit<ComponentProps<"button">, "children"> & IconProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`${LOOK} ${className}`}
      {...props}
    >
      <Icon name={icon} className="size-5.5" />
    </button>
  );
}

export function IconLink({
  icon,
  label,
  className = "",
  ...props
}: Omit<ComponentProps<typeof Link>, "children"> & IconProps) {
  return (
    <Link
      aria-label={label}
      title={label}
      className={`${LOOK} ${className}`}
      {...props}
    >
      <Icon name={icon} className="size-5.5" />
    </Link>
  );
}
