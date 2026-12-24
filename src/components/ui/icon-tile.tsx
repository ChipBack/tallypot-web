import { Icon, type IconName } from "./icon";

const TONES = {
  neutral: "bg-raised text-muted",
  brand: "bg-raised text-primary",
  good: "bg-raised text-success",
  waiting: "bg-warning-soft text-warning",
};

/** A small rounded square with an icon, at the start of a row or card. */
export function IconTile({
  icon,
  tone = "neutral",
}: {
  icon: IconName;
  tone?: keyof typeof TONES;
}) {
  return (
    <span
      className={`flex size-11 shrink-0 items-center justify-center rounded-control ${TONES[tone]}`}
    >
      <Icon name={icon} className="size-5.5" />
    </span>
  );
}
