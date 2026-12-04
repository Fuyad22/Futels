import { UpcomingPage } from "@/components/pages/upcoming";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/upcoming",
  title: "Upcoming apps",
  description:
    "The apps Futels is building next and when they are expected: Futels Vault, Futels CMS, Futels Shop for shops, Futels Clinic for clinics and more. Dates are estimates.",
});

export default function Page() {
  return <UpcomingPage lang="en" />;
}
