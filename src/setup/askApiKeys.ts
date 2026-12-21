import { password } from "@inquirer/prompts";
import { resolveApiKeys, storeApiKeys, type ApiKeys } from "../db/settingsRepository.js";

async function askOptionalKey(label: string): Promise<string | undefined> {
  const value = await password({ message: `${label} API key (leave empty to skip):`, mask: "*" });
  return value.trim() || undefined;
}

/** Asks for missing API keys (env or MongoDB), stores new ones, and returns the resolved keys. */
export async function askApiKeys(): Promise<ApiKeys> {
  const keys = await resolveApiKeys();
  if (keys.anthropicKey && keys.openaiKey) return keys;

  console.warn("\n⚠️  Make sure to have a spending limit on each api keys.\n");

  while (true) {
    const newKeys: ApiKeys = {
      anthropicKey: keys.anthropicKey ? undefined : await askOptionalKey("Anthropic"),
      openaiKey: keys.openaiKey ? undefined : await askOptionalKey("OpenAI"),
    };
    await storeApiKeys(newKeys);
    const merged = { anthropicKey: keys.anthropicKey ?? newKeys.anthropicKey, openaiKey: keys.openaiKey ?? newKeys.openaiKey };
    if (merged.anthropicKey || merged.openaiKey) return merged;
    console.log("At least one API key (Anthropic or OpenAI) is required.");
  }
}
