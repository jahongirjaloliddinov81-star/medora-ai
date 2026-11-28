"use client";

import { useRouter } from "next/navigation";
import { EmergencyScreen } from "@/components/emergency/emergency-screen";

export function EmergencyPageClient() {
  const router = useRouter();
  return (
    <div className="min-h-dvh bg-bg p-3 md:p-8">
      <EmergencyScreen onBack={() => (window.history.length > 1 ? router.back() : router.push("/"))} />
    </div>
  );
}
