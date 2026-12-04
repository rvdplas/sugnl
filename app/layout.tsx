import type { Metadata } from "next";
import Link from "next/link";
import { Plus_Jakarta_Sans, Sora } from "next/font/google";
import SiteHeader from "@/components/SiteHeader";
import CookieConsentBanner from "@/components/CookieConsentBanner";
import SiteBanner from "@/components/SiteBanner";
import ChristmasBattle from "@/components/christmas/ChristmasBattle";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/next"
import { siteUrl } from "@/lib/siteUrl";
import { getUpcomingBanners } from "@/lib/siteBanner";
import { isChristmasSeason } from "@/lib/christmasSeason";
import { featureFlags } from "@/lib/featureFlags";
import { connection } from "next/server";
import { headers } from "next/headers";
import "./globals.css";

const bodyFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-body",
});

const headingFont = Sora({
  subsets: ["latin"],
  variable: "--font-heading",
});

// Inline and render-blocking on purpose: applies a stored theme before first paint, so it never flashes.
// Without a stored choice, globals.css follows the system theme.
const THEME_INIT_SCRIPT = `try {
  var theme = localStorage.getItem("theme");
  if (theme === "light" || theme === "dark") document.documentElement.setAttribute("data-theme", theme);
} catch (_) {}`;

export const metadata: Metadata = {
  title: "SUGNL - Community Events",
  description: "Join our community events, meetups, and tech talks",
  metadataBase: siteUrl,
  icons: {
    icon: "/favicon.ico",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // The CSP nonce is per request; cached HTML carries a stale one and its inline hydration scripts get blocked.
  await connection();
  const banners = await getUpcomingBanners();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const christmas = isChristmasSeason() || featureFlags.christmasPreview;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body
        className={`${bodyFont.variable} ${headingFont.variable} antialiased`}
        suppressHydrationWarning
      >
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-100 focus:rounded-md focus:bg-(--button-primary) focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:outline-solid focus:outline-2 focus:outline-offset-2 focus:outline-(--focus-ring)"
        >
          Skip to main content
        </a>
        <SiteHeader christmas={christmas} />
        <SiteBanner banners={banners} />
        <main id="main" className="min-h-screen">{children}</main>
        <SpeedInsights />
        <Analytics />
        <CookieConsentBanner />
        {christmas && <ChristmasBattle />}
        <footer className="mt-16 border-t border-(--nav-line) bg-(--nav-bg)">
          <div className={`mx-auto max-w-6xl px-4 py-8 text-center text-sm text-(--nav-text-muted) ${christmas ? "pb-28" : ""}`}>
            <p>© {new Date().getFullYear()} SUGNL Community. All rights reserved.</p>
            <div className="mt-2 flex justify-center gap-4">
              <Link
                href="/privacy"
                className="underline-offset-4 hover:text-(--nav-text) hover:underline"
              >
                Privacy statement
              </Link>
              <button
                type="button"
                data-cc="show-preferencesModal"
                className="underline-offset-4 hover:text-(--nav-text) hover:underline"
              >
                Cookie settings
              </button>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
