import type { Metadata, Viewport } from "next";
import { Google_Sans, Google_Sans_Code, Google_Sans_Flex } from "next/font/google";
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

const description =
  "Futels is a software studio making small, sharp software one product at a time: client approvals first, then payments with Futels Finance, plus AI, education, agriculture and security tools, and custom websites and apps with Futels Developer.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "Futels: Future Intelligence Tools",
    template: "%s | Futels",
  },
  description,
  applicationName: "Futels",
  keywords: [
    "Futels",
    "client approval software",
    "payments platform",
    "software studio Bangladesh",
    "custom web development",
    "AI tools for business",
  ],
  openGraph: {
    type: "website",
    siteName: "Futels",
    title: "Futels: Future Intelligence Tools",
    description,
    url: "/",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Futels: Future Intelligence Tools",
    description,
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
        {children}
      </body>
    </html>
  );
}
