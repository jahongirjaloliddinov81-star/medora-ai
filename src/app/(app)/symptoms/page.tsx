import type { Metadata } from "next";
import { SymptomExplorer } from "@/features/symptom-assessment/symptom-explorer";

export const metadata: Metadata = { title: "Symptom Explorer" };

export default function SymptomsPage() {
  return <SymptomExplorer />;
}
