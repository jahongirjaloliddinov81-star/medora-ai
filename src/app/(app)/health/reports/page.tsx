import type { Metadata } from "next";
import { ReportsView } from "@/features/health-reports/reports-view";

export const metadata: Metadata = { title: "Health Reports" };

export default function ReportsPage() {
  return <ReportsView />;
}
