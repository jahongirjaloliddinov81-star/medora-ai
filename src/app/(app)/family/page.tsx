import type { Metadata } from "next";
import { FamilyView } from "@/features/family-profiles/family-view";

export const metadata: Metadata = { title: "Family Profiles" };

export default function FamilyPage() {
  return <FamilyView />;
}
