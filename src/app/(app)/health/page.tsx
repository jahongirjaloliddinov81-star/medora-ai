import type { Metadata } from "next";
import { HealthHub } from "@/features/health-profile/health-hub";

export const metadata: Metadata = { title: "My Health" };

export default function HealthPage() {
  return <HealthHub />;
}
