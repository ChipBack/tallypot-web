import type { Metadata } from "next";
import { AddressView } from "@/components/address-view";

export const metadata: Metadata = { title: "My address" };

export default function AddressPage() {
  return <AddressView />;
}
