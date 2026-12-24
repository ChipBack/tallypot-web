import type { Metadata, Viewport } from "next";
import { Inter, Outfit } from "next/font/google";
import type { ReactNode } from "react";
import { AlertsProvider } from "@/components/alerts/alerts-provider";
import { SiteHeader } from "@/components/site-header";
import { SPLASH_GATE } from "@/components/splash/gate";
import { Splash } from "@/components/splash/splash";
import { TabBar } from "@/components/tab-bar";
import { WalletProvider } from "@/components/wallet-provider";
import "./globals.css";

const font = Inter({ subsets: ["latin"], variable: "--font-app" });
const wordmark = Outfit({
  subsets: ["latin"],
  weight: "600",
  variable: "--font-mark",
});

export const metadata: Metadata = {
  title: { default: "ChipBack", template: "%s | ChipBack" },
  description:
    "Collect money as a group. If the target is missed, everyone can get their money back.",
};

export const viewport: Viewport = {
  themeColor: "#1f070d",
  // Draws behind the notch and home indicator. Our own padding keeps clear of them.
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The splash marks this element before React starts.
    <html
      lang="en"
      className={`${font.variable} ${wordmark.variable}`}
      suppressHydrationWarning
    >
      <body>
        <script dangerouslySetInnerHTML={{ __html: SPLASH_GATE }} />
        <Splash />
        <WalletProvider>
          <AlertsProvider>
            <SiteHeader />
            <TabBar />
            <main className="mx-auto w-full max-w-lg px-4 pt-6 pb-[calc(8rem+env(safe-area-inset-bottom))] lg:has-data-wide:max-w-5xl lg:pt-10 lg:pb-16">
              {children}
            </main>
          </AlertsProvider>
        </WalletProvider>
      </body>
    </html>
  );
}
