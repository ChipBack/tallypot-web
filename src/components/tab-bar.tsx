"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./ui/icon";
import { useWallet } from "./wallet-provider";

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/groups", label: "Groups", icon: "groups" },
  { href: "/history", label: "History", icon: "receipt" },
  { href: "/menu", label: "Menu", icon: "menu" },
];

/** Pages that a group's or the menu's own pages belong to. */
const SECTIONS: Record<string, string> = {
  collections: "/groups",
  groups: "/groups",
  history: "/history",
  menu: "/menu",
  send: "/menu",
  address: "/menu",
  alerts: "/menu",
};

export function isTab(pathname: string): boolean {
  return TABS.some(({ href }) => href === pathname);
}

/** The main places in the app: at the bottom on a phone, in the header on a computer. */
export function TabBar() {
  const { wallet } = useWallet();
  const pathname = usePathname();
  if (wallet.status !== "signed-in") return null;
  const section = SECTIONS[pathname.split("/")[1] ?? ""] ?? "/";

  return (
    <nav
      aria-label="Main"
      className="glass-floating fixed inset-x-4 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 mx-auto max-w-md rounded-full p-1.5 lg:absolute lg:top-[calc(2.25rem+env(safe-area-inset-top))] lg:bottom-auto"
    >
      <ul className="grid grid-cols-4 gap-1">
        {TABS.map(({ href, label, icon }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={
                pathname === href ? "page" : section === href ? true : undefined
              }
              className="group flex min-h-13 flex-col items-center justify-center gap-0.5 rounded-full text-muted transition-colors hover:text-text aria-[current]:bg-raised aria-[current]:text-text lg:min-h-11 lg:flex-row lg:gap-2"
            >
              <Icon
                name={icon}
                className="size-6 group-aria-[current]:text-primary lg:size-5"
              />
              {/* Scales with the screen too, so that four always fit side by side. */}
              <span className="text-[min(0.75rem,3.6vw)] font-medium lg:text-sm">
                {label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
