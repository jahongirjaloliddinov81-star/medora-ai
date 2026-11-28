import type { Metadata } from "next";
import { SignupForm } from "@/features/authentication/auth-forms";

export const metadata: Metadata = { title: "Create account" };

export default function Page() {
  return <SignupForm />;
}
