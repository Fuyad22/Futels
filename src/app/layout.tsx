import type { Metadata, Viewport } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { clerkAppearance } from "@/lib/clerk-appearance";
import { Google_Sans, Google_Sans_Code, Google_Sans_Flex } from "next/font/google";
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

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: DEFAULT_TITLE,
    template: "%s | Futels",
  },
  description: DEFAULT_DESCRIPTION,
  applicationName: "Futels",
  keywords: [
    "Futels",
    "Futels Technology",
    "Futels Bangladesh",
    "software company Bangladesh",
    "client approval software",
    "payments platform",
    "software studio Bangladesh",
    "custom web development",
    "AI tools for business",
  ],
  // Each public page sets its own canonical URL and og:url via pageMetadata().
  openGraph: {
    type: "website",
    siteName: "Futels",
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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${googleSansFlex.variable} ${googleSans.variable} ${googleSansCode.variable}`}
    >
      <body className="min-h-screen bg-paper font-sans text-ink antialiased">
        <ClerkProvider signInUrl="/login" signUpUrl="/signup" appearance={clerkAppearance}>
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}
