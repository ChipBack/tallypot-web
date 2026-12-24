"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { shortAddress } from "@/lib/address";
import { Notice } from "../ui/notice";
import { useAlerts } from "./alerts-provider";

/**
 * We sign people out after a week, but keep their alerts on, because a payout can
 * still come. This tells whoever uses the device next.
 */
export function StillOnNotice() {
  const { status } = useAlerts();
  const pathname = usePathname();
  // The Alerts page says this itself.
  if (status?.state !== "other-wallet" || pathname === "/alerts") return null;
  return (
    <Notice tone="info">
      This device still gets alerts for wallet {shortAddress(status.address)}.{" "}
      <Link href="/alerts" className="font-semibold text-primary underline">
        Change this
      </Link>
    </Notice>
  );
}
