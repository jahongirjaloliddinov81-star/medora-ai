import type { Metadata } from "next";
import { WellnessView } from "@/features/wellness/wellness-view";

export const metadata: Metadata = { title: "Wellness" };

export default function WellnessPage() {
  return <WellnessView />;
}
