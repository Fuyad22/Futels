import type { Metadata } from "next";
import { Google_Sans, Google_Sans_Code, Google_Sans_Flex } from "next/font/google";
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

const title = "Futels — One sharp tool at a time";
const description =
  "Futels is a software studio making small, sharp software one product at a time: client approvals first, then Futels AI, Education, Agriculture and Security, plus Futels Developer, which takes custom website and app projects today.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    siteName: "Futels",
    type: "website",
  },
  twitter: {
    card: "summary",
    title,
    description,
  },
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
