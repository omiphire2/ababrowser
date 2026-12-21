import FloatingContactAdmin from '@/components/FloatingContactAdmin';
import FloatingNotifications from '@/components/FloatingNotifications';
import FloatingSearchButton from '@/components/FloatingSearchButton';
import NewsPushPrompt from '@/components/NewsPushPrompt';
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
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
  title: "ABA Browser",
  description: "Fast browsing, live news, and community shares on ababrowser.com.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}        <NewsPushPrompt />
              <FloatingSearchButton />
              <FloatingNotifications />
              <FloatingContactAdmin />
      </body>
    </html>
  );
}
