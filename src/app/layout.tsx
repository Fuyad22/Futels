import type { Metadata, Viewport } from "next";
import { Google_Sans, Google_Sans_Code } from "next/font/google";
import localFont from "next/font/local";
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE } from "@/lib/seo";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

// Google's own type family, as used across Google's sites: Google Sans Flex
// for headings (with optical sizing, so large text gets display shapes),
// Google Sans for body text, Google Sans Code for monospace.
// Only the body fonts (Google Sans, Tiro Bangla) are preloaded. The heading font and the monospace one load when
// the page asks for them, so they don't hold up the first picture on slow internet.
//
// The heading font's files are in the repo, cut to the weights (400 to 700), sizes and characters our headings use: 49 KB
// instead of Google's 133 KB (brand/scripts/trim_heading_font.py, which prints the two character ranges below). Accented
// letters are in a file of their own under the same name; browsers fetch it only for a page that shows one.
const googleSansFlex = localFont({
  src: "../fonts/google-sans-flex.woff2",
  variable: "--font-google-sans-flex",
  weight: "400 700",
  display: "swap",
  preload: false,
  declarations: [
    { prop: "font-family", value: "googleSansFlex" },
    { prop: "unicode-range", value: "U+20-7E, U+A0, U+A9, U+AB, U+B7, U+BB, U+D7, U+2009, U+2013-2014, U+2018-2019, U+201C-201D, U+2022, U+2026, U+20AC, U+2122, U+2212" },
  ],
});

const googleSansFlexAccents = localFont({
  src: "../fonts/google-sans-flex-accents.woff2",
  variable: "--font-google-sans-flex-accents",
  weight: "400 700",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: "font-family", value: "googleSansFlex" },
    { prop: "unicode-range", value: "U+A1-A8, U+AA, U+AC-B6, U+B8-BA, U+BC-D6, U+D8-FF, U+102, U+131, U+152-153, U+2BB-2BC, U+2C6, U+2DA, U+2DC, U+300-301, U+303-304, U+308-309, U+323, U+329, U+2002, U+200B, U+201A, U+201E, U+2039-203A, U+2044" },
  ],
});

const googleSans = Google_Sans({
  variable: "--font-google-sans",
  subsets: ["latin"],
});

const googleSansCode = Google_Sans_Code({
  variable: "--font-google-sans-code",
  subsets: ["latin"],
  preload: false,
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
      className={`${googleSansFlex.variable} ${googleSansFlexAccents.variable} ${googleSans.variable} ${googleSansCode.variable} ${tiroBangla.variable}`}
    >
      <head>
        {/* Google Tag Manager (container GTM-NLXBRWM7): Google Analytics and Search Console verification run through it.
            The page-view event is noted at once; the file itself (about 180 KB) is fetched once the page has loaded and
            been drawn (on a fast connection it can finish loading before it is drawn), or three seconds after loading. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer=window.dataLayer||[];window.dataLayer.push({"gtm.start":Date.now(),event:"gtm.js"});window.addEventListener("load",function(){var added;function add(){if(added)return;added=true;var s=document.createElement("script");s.async=true;s.src="https://www.googletagmanager.com/gtm.js?id=${GTM_ID}";document.head.appendChild(s)}requestAnimationFrame(function(){setTimeout(add)});setTimeout(add,3000)});`,
          }}
        />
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
