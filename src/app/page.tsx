import { DashboardClient } from "@/components/DashboardClient";
import { getDashboardData } from "@/lib/server-data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await getDashboardData();
  return <DashboardClient initialData={data} />;
}
