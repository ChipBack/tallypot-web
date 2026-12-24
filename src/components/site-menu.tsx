"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAlerts } from "./alerts/alerts-provider";
import { Notice } from "./ui/notice";
import { useAction } from "./use-action";
import { useWallet } from "./wallet-provider";

const LINKS = [
  { href: "/", label: "My wallet" },
  { href: "/groups", label: "My groups" },
  { href: "/history", label: "History" },
  { href: "/send", label: "Send money" },
  { href: "/address", label: "My address" },
  { href: "/alerts", label: "Alerts" },
];

const ITEM =
  "flex min-h-12 w-full cursor-pointer items-center rounded-control px-4 text-left font-medium hover:bg-background aria-[current=page]:bg-primary-soft aria-[current=page]:text-primary-hover";

/** Everything the owner of the open wallet can go to. */
export function SiteMenu() {
  const { signOut } = useWallet();
  const alerts = useAlerts();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const leaving = useAction();

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: Event) {
      if (!menu.current?.contains(event.target as Node)) setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  async function leave() {
    // First, so that nobody signs out while their alerts still come here.
    await alerts.turnOff();
    await signOut();
  }

  return (
    <div ref={menu} className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="site-menu"
        onClick={() => setOpen(!open)}
        className="flex min-h-11 cursor-pointer items-center gap-2 rounded-control border border-control bg-surface px-4 font-semibold hover:bg-background"
      >
        Menu
        <svg
          aria-hidden="true"
          viewBox="0 0 12 8"
          className={`w-3 fill-none stroke-current stroke-2 ${open ? "rotate-180" : ""}`}
        >
          <path d="m1 1 5 5 5-5" />
        </svg>
      </button>
      <nav
        id="site-menu"
        aria-label="Menu"
        hidden={!open}
        className="absolute right-0 z-10 mt-2 w-60 rounded-card border border-border bg-surface p-2 shadow-lg"
      >
        <ul>
          {LINKS.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={pathname === href ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={ITEM}
              >
                {label}
              </Link>
            </li>
          ))}
          <li className="mt-2 border-t border-border pt-2">
            <button
              type="button"
              disabled={leaving.pending}
              aria-describedby={alerts.receiving ? "sign-out-alerts" : undefined}
              onClick={() => leaving.run(leave)}
              className={ITEM}
            >
              Sign out
            </button>
            {alerts.receiving && (
              <p id="sign-out-alerts" className="px-4 pb-2 text-sm text-muted">
                This also turns off alerts on this device.
              </p>
            )}
          </li>
        </ul>
        {leaving.error && <Notice tone="error">{leaving.error}</Notice>}
      </nav>
    </div>
  );
}
