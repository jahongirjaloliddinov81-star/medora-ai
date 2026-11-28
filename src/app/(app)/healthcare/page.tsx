import type { Metadata } from "next";
import { HealthcareView } from "@/features/healthcare/healthcare-view";

export const metadata: Metadata = { title: "Nearby Healthcare" };

export default function HealthcarePage() {
  return <HealthcareView />;
}
