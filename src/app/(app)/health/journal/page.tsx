import type { Metadata } from "next";
import { JournalView } from "@/features/health-journal/journal-view";

export const metadata: Metadata = { title: "Health Journal" };

export default function JournalPage() {
  return <JournalView />;
}
