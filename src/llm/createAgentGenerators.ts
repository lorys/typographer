import type { LlmConfig } from "../config/llmConfig.js";
import { createAnthropicGenerator } from "./anthropicGenerator.js";
import { createOpenAiImageGenerator } from "./imageGenerator.js";
import { createLocalGenerator } from "./localGenerator.js";
import { createOpenAiGenerator } from "./openaiGenerator.js";
import type { ImageGenerator, TextGenerator } from "./types.js";

export interface AgentGenerators {
  /** Decides what to write: brief, review, proofreading, metadata. */
  editorial: TextGenerator;
  /** Writes the articles. */
  writing: TextGenerator;
  /** Draws the cover images. Missing when the provider cannot draw. */
  images?: ImageGenerator;
}

/** The only place that knows which provider plays which agent. */
export function createAgentGenerators(config: LlmConfig): AgentGenerators {
  if (config.provider === "local") {
    const generator = createLocalGenerator(config);
    return { editorial: generator, writing: generator };
  }
  return {
    editorial: createAnthropicGenerator(config.anthropicKey),
    writing: createOpenAiGenerator(config.openaiKey),
    images: createOpenAiImageGenerator(config.openaiKey),
  };
}
