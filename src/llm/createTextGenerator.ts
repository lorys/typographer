import { createAnthropicGenerator } from "./anthropicGenerator.js";
import { createOpenAiGenerator } from "./openaiGenerator.js";
import type { LlmProvider, TextGenerator } from "./types.js";
import type { ApiKeys } from "../db/settingsRepository.js";

export function createTextGenerator(provider: LlmProvider, keys: ApiKeys): TextGenerator {
  if (provider === "anthropic") {
    if (!keys.anthropicKey) throw new Error("Profile uses Anthropic but no Anthropic key is configured.");
    return createAnthropicGenerator(keys.anthropicKey);
  }
  if (!keys.openaiKey) throw new Error("Profile uses OpenAI but no OpenAI key is configured.");
  return createOpenAiGenerator(keys.openaiKey);
}
