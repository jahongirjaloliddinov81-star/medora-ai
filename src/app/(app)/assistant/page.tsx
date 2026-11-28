import type { Metadata } from "next";
import { AssistantView } from "@/features/consultation/assistant-view";

export const metadata: Metadata = { title: "AI Health Assistant" };

export default function AssistantPage() {
  return <AssistantView />;
}
