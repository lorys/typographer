import { password } from "@inquirer/prompts";
import { required } from "../cli/validators.js";
import { resolveApiKeys, storeApiKeys } from "../db/settingsRepository.js";

async function askKey(label: string): Promise<string> {
  return (await password({ message: `${label} API key:`, mask: "*", validate: required })).trim();
}

/** Asks for the missing API keys (both are mandatory) and stores them. */
export async function askApiKeys(): Promise<void> {
  const keys = await resolveApiKeys();
  if (keys.anthropicKey && keys.openaiKey) return;

  console.warn("\n⚠️  Make sure to have a spending limit on each api keys.\n");
  const anthropicKey = keys.anthropicKey ?? (await askKey("Anthropic (Claude decides what to write)"));
  const openaiKey = keys.openaiKey ?? (await askKey("OpenAI (writes the articles and images)"));
  await storeApiKeys({ anthropicKey, openaiKey });
}
