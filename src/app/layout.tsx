import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";
import { WalletProvider } from "@/components/wallet-provider";
import "./globals.css";

const font = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-app",
});

export const metadata: Metadata = {
  title: { default: "ChipBack", template: "%s | ChipBack" },
  description:
    "Collect money as a group. If the target is missed, everyone can get their money back.",
};

export const viewport: Viewport = { themeColor: "#fbf7ef" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={font.variable}>
      <body>
        <WalletProvider>
          <SiteHeader />
          <main className="mx-auto w-full max-w-lg px-4 py-8 sm:py-12 lg:has-data-wide:max-w-5xl">
            {children}
          </main>
        </WalletProvider>
      </body>
    </html>
  );
}
