import type { Metadata } from "next";
import { LearnView } from "@/features/wellness/learn-view";

export const metadata: Metadata = { title: "Health Education" };

export default function LearnPage() {
  return <LearnView />;
}
