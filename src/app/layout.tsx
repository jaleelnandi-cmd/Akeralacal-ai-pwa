import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { PwaRegister } from "@/components/PwaRegister";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title: {
    default: "NutriTrack AI · കേരള കാൽ AI",
    template: "%s · NutriTrack AI",
  },
  description: "NutriTrack - ഭക്ഷണ ട്രാക്കിംഗ് ആപ്പ് (മെഡിക്കൽ ഉപദേശമല്ല)",
  applicationName: "NutriTrack AI",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "NutriTrack",
  },
  icons: {
    icon: "/nutritrack-logo.svg",
    shortcut: "/nutritrack-logo.svg",
    apple: "/nutritrack-logo.svg",
  },
  openGraph: {
    title: "NutriTrack",
    description: "NutriTrack - ഭക്ഷണ ട്രാക്കിംഗ് ആപ്പ് (മെഡിക്കൽ ഉപദേശമല്ല)",
    type: "website",
    images: ["/images/hero-kerala-table.jpg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#661c27",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Noto+Sans+Malayalam:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <PwaRegister>{children}</PwaRegister>
      </body>
    </html>
  );
}
