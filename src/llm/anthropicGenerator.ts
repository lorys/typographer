import Anthropic from "@anthropic-ai/sdk";
import { env } from "../config/env.js";
import { assertCompleteAnswer, type TextGenerator, type TextRequest } from "./types.js";

export function createAnthropicGenerator(apiKey: string): TextGenerator {
  const client = new Anthropic({ apiKey });
  return {
    async generateText({ system, messages, maxTokens = 16000 }: TextRequest) {
      const response = await client.messages.create({
        model: env.anthropicModel(),
        max_tokens: maxTokens,
        system,
        messages,
      });
      const text = response.content
        .map((block) => (block.type === "text" ? block.text : ""))
        .join("")
        .trim();
      return assertCompleteAnswer(text, response.stop_reason === "max_tokens");
    },
  };
}
