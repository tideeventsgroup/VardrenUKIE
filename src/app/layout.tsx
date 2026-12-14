import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "@fontsource/poppins/800.css";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { Toaster } from "@/components/ui/toast";
import { PwaProvider } from "@/components/providers/pwa";
import { BrandRuntime } from "@/components/brand/brand-runtime";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.BETTER_AUTH_URL ?? "http://localhost:3000"),
  title: { default: "Opero · Operational software for UK security companies", template: "%s · Opero" },
  manifest: "/manifest.webmanifest",
  applicationName: "Opero",
  appleWebApp: { capable: true, title: "Opero", statusBarStyle: "default" },
  icons: { icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }, { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }], apple: "/icons/apple-touch-icon.png" },
  description: "Opero. Empowering the frontline. One officer. One device. One platform.",
  openGraph: { siteName: "Opero", type: "website", locale: "en_GB", title: "Opero · Empowering the frontline", description: "One secure platform for incidents, the occurrence book, notebooks, intelligence and tracked communications." },
};

export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ffffff" }, { media: "(prefers-color-scheme: dark)", color: "#0b1527" }],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const themeScript = `try{var q=new URLSearchParams(location.search).get('theme');if(q==='dark'||q==='light')localStorage.setItem('opero-theme',q);var t=localStorage.getItem('opero-theme');document.documentElement.dataset.theme=(t==='dark'?'dark':'light')}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB" data-theme="light" suppressHydrationWarning className="h-full">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full">
        <ThemeProvider>
          <PwaProvider>
            <BrandRuntime />
            {children}
            <Toaster />
          </PwaProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
