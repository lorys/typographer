import OpenAI from "openai";
import { env } from "../config/env.js";
import type { TextGenerator, TextRequest } from "./types.js";

export function createOpenAiGenerator(apiKey: string): TextGenerator {
  const client = new OpenAI({ apiKey });
  return {
    async generateText({ system, messages, maxTokens = 8000 }: TextRequest) {
      const response = await client.chat.completions.create({
        model: env.openaiModel(),
        max_completion_tokens: maxTokens,
        messages: [{ role: "system", content: system }, ...messages],
      });
      return response.choices[0]?.message?.content?.trim() ?? "";
    },
  };
}
