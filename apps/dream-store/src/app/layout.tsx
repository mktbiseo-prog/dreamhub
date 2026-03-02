import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { LanguageSelector } from "@dreamhub/ui";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Providers } from "./Providers";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  display: "swap",
  variable: "--font-plus-jakarta",
});

export const metadata: Metadata = {
  title: "Dream Store | Dream Hub",
  description: "Support someone's dream, not just buy a product.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${plusJakarta.variable} ${inter.className}`} suppressHydrationWarning>
      <head>
        {/* Bug 6 fix: inline script to set dark class before paint to prevent FOUC */}
        <script dangerouslySetInnerHTML={{ __html: `
  try {
    if (localStorage.theme === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch(e) {}
` }} />
      </head>
      <body className="min-h-screen antialiased">
        <Providers>
          <LanguageSelector />
          <Navbar />
          {children}
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
