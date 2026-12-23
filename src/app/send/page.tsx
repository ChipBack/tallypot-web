import type { Metadata } from "next";
import { SendMoneyView } from "@/components/send-money-view";

export const metadata: Metadata = { title: "Send money" };

export default function SendMoneyPage() {
  return <SendMoneyView />;
}
