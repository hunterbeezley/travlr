import type { Metadata, Viewport } from "next";
import { SITE_URL } from "@/lib/siteUrl";
import { fontVariables } from "@/styles/fonts";
import "@/styles/theme.css";
import "./globals.css";
import ConsentBanner from "@/components/ConsentBanner";
import PasswordLinkRedirect from "@/components/PasswordLinkRedirect";
import PWARegister from "@/components/PWARegister";
import PWAInstallPrompt from "@/components/PWAInstallPrompt";
import VisitCounter from "@/components/VisitCounter";

export const metadata: Metadata = {
  metadataBase: SITE_URL,
  title: "Travlr - Places from locals",
  description: "Find places through stories by people who know the city.",
  applicationName: "Travlr",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Travlr",
  },
  formatDetection: {
    telephone: false,
  },
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/icon-152.png", sizes: "152x152", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
  },
  keywords: [
    "travel",
    "maps",
    "places",
    "stories",
    "social",
    "discover",
    "explore",
  ],
  authors: [{ name: "Travlr" }],
  creator: "Travlr",
  publisher: "Travlr",
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Travlr",
    title: "Travlr - Places from locals",
    description: "Find places through stories by people who know the city.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Travlr - Places from locals",
    description: "Find places through stories by people who know the city.",
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#121314' },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={fontVariables}>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Travlr" />
        <link rel="apple-touch-icon" href="/icons/icon-192.png" />
        <link rel="apple-touch-icon" sizes="152x152" href="/icons/icon-152.png" />
        <link rel="apple-touch-icon" sizes="192x192" href="/icons/icon-192.png" />
        <link rel="apple-touch-icon" sizes="512x512" href="/icons/icon-512.png" />
      </head>
      <body className="antialiased">
        <PasswordLinkRedirect />
        <PWARegister />
        {children}
        <ConsentBanner />
        <PWAInstallPrompt />
        <VisitCounter />
      </body>
    </html>
  );
}
