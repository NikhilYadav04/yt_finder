import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { siteUrl } from "@/lib/creators";
import { TopBanner } from "@/components/LiveCounter";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const title = "Recap Twin: find the person with the same YouTube Recap as you";
const description =
  "Drop your YouTube Recap 2026 screenshot and meet your Recap Twin, the person whose year on YouTube matches yours. See how many other Top Fans of your creators are here. Free, no login.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: title, template: "%s · Recap Twin" },
  description,
  openGraph: { title: "Who watched exactly what you watched?", description, siteName: "Recap Twin", type: "website" },
  twitter: { card: "summary_large_image", title: "Who watched exactly what you watched?", description },
};

export const viewport: Viewport = { themeColor: "#0B0C0F" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        <TopBanner />
        {children}
      </body>
    </html>
  );
}
