import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { CartProvider } from "./components/CartProvider";
import WayfinderDrawer from "./components/WayfinderDrawer";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Wayfell — Good things for going further",
  description: "Well-made outdoor and travel kit, thoughtfully chosen for wherever the path takes you.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#f7f6f2] font-sans text-[#20231f]">
        <CartProvider>
          {children}
          {/* Decision: in the layout, so opening a product does not unmount the chat. */}
          <WayfinderDrawer />
        </CartProvider>
        <SpeedInsights />
      </body>
    </html>
  );
}
