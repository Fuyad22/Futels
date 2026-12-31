import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";
import { TEXT_FONT } from "@/lib/fonts";
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE } from "@/lib/seo";
import { siteUrl } from "@/lib/site-url";
// Google's own type family, as used across Google's sites (Google Sans for text, Google Sans Flex for headings, Google
// Sans Code for code), and Tiro Bangla for Bangla. Our own small files: brand/scripts/trim_fonts.py.
import "./fonts.css";
import "./globals.css";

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
  // Asked for before the style sheets are read. The other fonts of the first screen: components/first-fonts.tsx.
  preload(TEXT_FONT, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Notes on <html> that the address, or the link just tapped, leads to a part of a page (/#contact). Then the whole page is
            laid out at once, so the browser scrolls to the right place: "the top first" in marketing.css. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(page){if(location.hash)page.setAttribute("data-whole","");addEventListener("click",function(e){var link=e.target.closest&&e.target.closest("a[href]");if(link)page.toggleAttribute("data-whole",!!link.hash)},true)})(document.documentElement)`,
          }}
        />
        {/* Google Tag Manager (container GTM-NLXBRWM7): Google Analytics and Search Console verification run through it.
            The page-view event is noted at once; the file itself (about 180 KB) is fetched once the page has loaded, been
            drawn (on a fast connection it can finish loading before it is drawn) and has a free moment, or three seconds
            after loading. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer=window.dataLayer||[];window.dataLayer.push({"gtm.start":Date.now(),event:"gtm.js"});window.addEventListener("load",function(){var added;function add(){if(added)return;added=true;var s=document.createElement("script");s.async=true;s.src="https://www.googletagmanager.com/gtm.js?id=${GTM_ID}";document.head.appendChild(s)}requestAnimationFrame(function(){window.requestIdleCallback?requestIdleCallback(add):setTimeout(add,300)});setTimeout(add,3000)});`,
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
