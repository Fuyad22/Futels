import { FutelsSecurityPage } from "@/components/pages/futels-security";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/futels-security",
  title: "Free website security check",
  description:
    "Futels Security: check your website's HTTPS, certificate, security headers, cookies and email protection (SPF, DMARC) for free in about ten seconds, then let us fix what it finds.",
});

export default function Page() {
  return <FutelsSecurityPage lang="en" />;
}
