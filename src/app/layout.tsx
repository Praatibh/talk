import type { Metadata } from "next";
import "./globals.css";
import VisualEditsMessenger from "../visual-edits/VisualEditsMessenger";
import ErrorReporter from "@/components/ErrorReporter";
import Script from "next/script";
import { IBM_Plex_Mono } from "next/font/google";

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-bloomberg",
});

export const metadata: Metadata = {
  title: "THE TALK | Patent Intelligence",
  description: "Bloomberg-style patent research platform for journalists and researchers.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${ibmPlexMono.variable} antialiased bg-black text-bloomberg-amber`}>
        <Script
          id="orchids-browser-logs"
          src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/scripts/orchids-browser-logs.js"
          strategy="afterInteractive"
          integrity="sha384-9WlsGbt3++OJ/ga8MAPyGjRFCMFLCHKEhWbC8x0F9D+SCH1Q4cGLB1I9gyn69cV8"
          crossOrigin="anonymous"
          data-orchids-project-id="0e719875-a39f-441c-9251-e3bab0bb3fdf"
        />
        <ErrorReporter />
        <Script
          id="route-messenger"
          src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/scripts/route-messenger.js"
          strategy="afterInteractive"
          integrity="sha384-KgpABzTUFVm8huRcInBl3pBEbwzANs2xx0GTYjUjy4c+eXwQf3CQtsPiqtTSUBv7"
          crossOrigin="anonymous"
          data-target-origin="*"
          data-message-type="ROUTE_CHANGE"
          data-include-search-params="true"
          data-only-in-iframe="true"
          data-debug="true"
          data-custom-data='{"appName": "YourApp", "version": "1.0.0", "greeting": "hi"}'
        />
        {children}
        <VisualEditsMessenger />
      </body>
    </html>
  );
}
