import "server-only";
import { getServerEnv } from "@/config/env";
import { AnthropicProvider } from "./anthropic-provider";
import { DemoProvider } from "./demo-provider";
import type { AIProvider } from "./provider";

let cached: AIProvider | undefined;

/** Selects the configured provider. Falls back to the clearly labelled demo provider. */
export function getAIProvider(): AIProvider {
  if (cached) return cached;
  const env = getServerEnv();
  cached = env.aiProvider !== "demo" && env.anthropicApiKey ? new AnthropicProvider(env.anthropicApiKey, env.aiModel) : new DemoProvider();
  return cached;
}

export { runAI } from "./service";
