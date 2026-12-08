import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { SITE_URL } from "@/lib/env";
import { LANDING_DESCRIPTION, LANDING_TITLE } from "@/content/landing";
import Providers from "@/app/providers";
import "@/theme/global.css";
import "@/styles/Mobile.css";

/**
 * Self-hosted by next/font instead of the old `@import` inside global.css and the `<link>` in
 * index.html. Both were render-blocking requests to fonts.googleapis.com; this inlines the font
 * with the build and removes the layout shift. Space Grotesk was loaded by index.html but never
 * referenced by any stylesheet, so it is simply gone.
 */
const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--vx-font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: LANDING_TITLE,
    template: "%s · Voxlae",
  },
  description: LANDING_DESCRIPTION,
  authors: [{ name: "Voxlae" }],

  openGraph: {
    type: "website",
    siteName: "Voxlae",
    url: "/",
    title: LANDING_TITLE,
    description: LANDING_DESCRIPTION,
    images: [
      {
        url: "/og/default",
        width: 1200,
        height: 630,
        alt: "Voxlae — Your influence. Your own business.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: LANDING_TITLE,
    description: LANDING_DESCRIPTION,
    images: ["/og/default"],
  },
};

export const viewport: Viewport = {
  themeColor: "#FF6B2C",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

/**
 * Applies the saved light/dark preference to <html> before first paint, so there is no flash of
 * the wrong theme. Must stay in sync with src/context/ThemeContext.tsx (key "vx-theme",
 * attribute data-theme). Inline and synchronous on purpose — deferring it reintroduces the flash.
 */
const THEME_PREPAINT = `(function(){try{var p=localStorage.getItem('vx-theme');var d=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;var r=(p==='dark'||p==='light')?p:(d?'dark':'light');var e=document.documentElement;e.setAttribute('data-theme',r);e.style.colorScheme=r;}catch(e){}})();`;

export default function DocumentLayout({ children, analytics }: { children: React.ReactNode; analytics?: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning data-clarity-mask="true">
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_PREPAINT }} />
      </head>
      <body>
        <Providers>{children}</Providers>
        {analytics}
      </body>
    </html>
  );
}
