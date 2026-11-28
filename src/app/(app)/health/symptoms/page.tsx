import type { Metadata } from "next";
import { SymptomHistoryView } from "@/features/health-journal/symptom-history-view";

export const metadata: Metadata = { title: "Symptom History" };

export default function SymptomHistoryPage() {
  return <SymptomHistoryView />;
}
