import type { Metadata } from "next";
import { MedicineExplorer } from "@/features/medication/medicine-explorer";

export const metadata: Metadata = { title: "Medicine Explorer" };

export default function MedicinesPage() {
  return <MedicineExplorer />;
}
