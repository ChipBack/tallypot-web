import Link from "next/link";
import type { ReactNode } from "react";
import { shortAddress } from "@/lib/address";
import { Icon, type IconName } from "../ui/icon";
import { Mark } from "../ui/mark";

/** What people come here to do, with their address peeking out from behind. */
export function QuickActions({
  address,
  funding,
  onGetTestMoney,
}: {
  address: string;
  /** Whether test money is on its way. */
  funding: boolean;
  onGetTestMoney: () => void;
}) {
  return (
    <section aria-label="Quick actions">
      <Link
        href="/address"
        className="glass-lit mx-3 -mb-5 flex min-h-16 flex-wrap items-center gap-x-2 rounded-t-card px-5 pt-1 pb-6 transition hover:brightness-125"
      >
        <span className="font-medium">My address</span>
        <Icon name="next" className="size-4 text-muted" />
        <span className="ml-auto text-sm text-muted">
          {shortAddress(address)}
        </span>
        <Mark className="size-6" />
      </Link>
      <div className="glass-warm relative grid grid-cols-4 gap-1 rounded-card px-2 py-5">
        <button
          type="button"
          aria-label="Get test money"
          disabled={funding}
          onClick={onGetTestMoney}
          className="group cursor-pointer disabled:cursor-progress"
        >
          <Round icon="down" main busy={funding}>
            {funding ? "Getting it…" : "Test money"}
          </Round>
        </button>
        <Link href="/send" className="group">
          <Round icon="up">Send</Round>
        </Link>
        <Link href="/groups" className="group">
          <Round icon="groups">My groups</Round>
        </Link>
        <Link href="/groups/new" className="group">
          <Round icon="plus">New group</Round>
        </Link>
      </div>
      <p role="status" className="sr-only">
        {funding && "Getting test money…"}
      </p>
    </section>
  );
}

function Round({
  icon,
  main = false,
  busy = false,
  children,
}: {
  icon: IconName;
  main?: boolean;
  busy?: boolean;
  children: ReactNode;
}) {
  return (
    <span className="flex flex-col items-center gap-2.5">
      <span
        className={`flex size-14 items-center justify-center rounded-full transition group-active:scale-95 motion-reduce:transform-none ${
          main
            ? "action group-hover:brightness-110"
            : "bg-raised group-hover:bg-raised-hover"
        }`}
      >
        <Icon
          name={icon}
          className={`size-6 ${busy ? "motion-safe:animate-bounce" : ""}`}
        />
      </span>
      <span
        className={`text-center text-[min(0.8125rem,3.6vw)] leading-tight ${main ? "" : "text-muted"}`}
      >
        {children}
      </span>
    </span>
  );
}
