import type { Metadata } from "next";
import { MedicationsView } from "@/features/medication/medications-view";

export const metadata: Metadata = { title: "Medication History" };

export default function MedicationsPage() {
  return <MedicationsView />;
}
