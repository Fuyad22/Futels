import { DashboardView } from "@/components/dashboard-view";
import { requireUser } from "@/lib/auth/session";
import { PRIVATE_PAGE } from "@/lib/seo";

export const metadata = {
  title: "Dashboard",
  robots: PRIVATE_PAGE,
};

// The signed-in home. The layout is components/dashboard-view.tsx, which takes the member as a prop.
export default async function DashboardPage() {
  const user = await requireUser();
  return <DashboardView user={user} />;
}
