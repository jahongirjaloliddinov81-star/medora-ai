import type { Metadata } from "next";
import { FamilyCard, InsightsCard, LatestAssessment, OverviewStats, QuickActions, RemindersCard, SafetyCard, TemperatureCard, TimelineCard, Welcome, WellnessToday } from "@/components/dashboard/widgets";

export const metadata: Metadata = { title: "Overview" };

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <Welcome />
      <QuickActions />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          <OverviewStats />
          <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <TemperatureCard />
            <InsightsCard />
          </div>
          <TimelineCard />
        </div>
        <aside className="space-y-6" aria-label="Context">
          <SafetyCard />
          <RemindersCard />
          <LatestAssessment />
          <WellnessToday />
          <FamilyCard />
        </aside>
      </div>
    </div>
  );
}
