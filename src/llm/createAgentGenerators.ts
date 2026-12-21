import type { RequiredApiKeys } from "../db/settingsRepository.js";
import { createAnthropicGenerator } from "./anthropicGenerator.js";
import { createOpenAiGenerator } from "./openaiGenerator.js";
import type { TextGenerator } from "./types.js";

export interface AgentGenerators {
  /** Claude decides what to write: brief, review, proofreading, metadata. */
  editorial: TextGenerator;
  /** OpenAI writes the articles. */
  writing: TextGenerator;
}

export function createAgentGenerators(keys: RequiredApiKeys): AgentGenerators {
  return {
    editorial: createAnthropicGenerator(keys.anthropicKey),
    writing: createOpenAiGenerator(keys.openaiKey),
  };
}
