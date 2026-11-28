import { connection } from "next/server";
import { getAIProvider } from "@/lib/ai";
import { json } from "@/lib/api/http";

export async function GET() {
  await connection();
  const p = getAIProvider();
  return json({ provider: p.id, demo: p.isDemo });
}
