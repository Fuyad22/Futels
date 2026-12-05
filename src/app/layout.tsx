import type { Metadata, Viewport } from "next";
import { Google_Sans, Google_Sans_Code, Google_Sans_Flex } from "next/font/google";
import localFont from "next/font/local";
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE } from "@/lib/seo";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

// Google's own type family, as used across Google's sites: Google Sans Flex
// for headings (with optical sizing, so large text gets display shapes),
// Google Sans for body text, Google Sans Code for monospace.
const googleSansFlex = Google_Sans_Flex({
  variable: "--font-google-sans-flex",
  subsets: ["latin"],
  axes: ["opsz"],
});

const googleSans = Google_Sans({
  variable: "--font-google-sans",
  subsets: ["latin"],
});

const googleSansCode = Google_Sans_Code({
  variable: "--font-google-sans-code",
  subsets: ["latin"],
});

// Bangla text: Tiro Bangla (Google Fonts, SIL Open Font License, see src/fonts/TiroBangla-OFL.txt),
// the same face as Futels Education and ফসলবন্ধু. The file holds only Bengali characters and
// unicode-range limits it to them, so it can lead every font stack (globals.css, marketing.css)
// without touching English letters or digits. It has one weight, regular.
const tiroBangla = localFont({
  src: "../fonts/tiro-bangla-bengali.woff2",
  variable: "--font-bengali",
  weight: "400",
  display: "swap",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0951-0952, U+0964-0965, U+0980-09FE, U+200C-200D, U+25CC" }],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: DEFAULT_TITLE,
    template: "%s | Futels Technology",
  },
  description: DEFAULT_DESCRIPTION,
  applicationName: "Futels Technology",
  keywords: [
    "Futels",
    "Futels Technology",
    "Futels Bangladesh",
    "software company Bangladesh",
    "software studio Bangladesh",
    "custom web development",
    "AI tools for business",
  ],
  // Each public page sets its own canonical URL and og:url via pageMetadata().
  openGraph: {
    type: "website",
    siteName: "Futels Technology",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  formatDetection: { email: false, telephone: false, address: false },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

const GTM_ID = "GTM-NLXBRWM7";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${googleSansFlex.variable} ${googleSans.variable} ${googleSansCode.variable} ${tiroBangla.variable}`}
    >
      <head>
        {/* Google Tag Manager (container GTM-NLXBRWM7): Google Analytics and Search Console verification run through it.
            The first line starts GTM's page-view event; the file loads without holding up the page. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer=window.dataLayer||[];window.dataLayer.push({"gtm.start":Date.now(),event:"gtm.js"});`,
          }}
        />
        <script async src={`https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`} />
      </head>
      <body className="min-h-screen bg-paper font-sans text-ink antialiased">
        {/* Clerk is added only where sign-in UI is shown (components/clerk-root.tsx). */}
        {children}
        {/* Warns visitors if the site is shown on someone else's domain (a copy). See public/domain-guard.js. */}
        <script src="/domain-guard.js" defer />
      </body>
    </html>
  );
}
