import type { Metadata } from "next";
import { EmergencyPageClient } from "./client";

export const metadata: Metadata = { title: "Emergency" };

export default function EmergencyPage() {
  return <EmergencyPageClient />;
}
