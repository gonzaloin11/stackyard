import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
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
  title: "Stackyard",
  description: "One fast, searchable hub for developer knowledge.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-scroll-behavior lets Next turn off the homepage's smooth scrolling during route changes
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`dark ${geistSans.variable} ${geistMono.variable}`}
    >
      <body>
        {children}
        {/* The app is dark-only for now and has no theme provider, so pin the toast theme.
            Top center keeps toasts off the item drawer's action bar, which sits bottom right. */}
        <Toaster theme="dark" position="top-center" />
      </body>
    </html>
  );
}
