import type { Metadata, Viewport } from "next";
import { Archivo, Inter_Tight } from "next/font/google";
import { BackButton, Cursor, Motion, Preloader, SmoothScroll } from "@/components/effects";
import "./globals.css";

// Archivo carries a width axis (62–125) used for the wide display type.
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });
const interTight = Inter_Tight({ subsets: ["latin"], variable: "--font-inter-tight", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Miraj, Graphic Designer", template: "%s | Miraj" },
  description:
    "Minhaj Abedin Hasan Miraj, senior graphic designer in Narayanganj, Bangladesh. Brand identity, campaigns, social, print and motion since 2016.",
};

export const viewport: Viewport = { themeColor: "#D9D6D2" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // hero-pending hides hero parts until the intro runs; removed by <Preloader>.
    <html lang="en" className={`${archivo.variable} ${interTight.variable} hero-pending`} suppressHydrationWarning>
      <body>
        <noscript>
          <style>{`.hero-pending .hero [data-in], .hero-pending .hero .mark .ch i, .hero-pending .hero .photo, .hero-pending .hero .nav { opacity: 1 !important; }`}</style>
        </noscript>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Preloader />
        <Cursor />
        <SmoothScroll />
        <main id="main">
          <Motion>{children}</Motion>
        </main>
        <BackButton />
      </body>
    </html>
  );
}
