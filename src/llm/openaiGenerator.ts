import OpenAI from "openai";
import { env } from "../config/env.js";
import { assertCompleteAnswer, type TextGenerator, type TextRequest } from "./types.js";

export function createOpenAiGenerator(apiKey: string): TextGenerator {
  const client = new OpenAI({ apiKey });
  return {
    async generateText({ system, messages, maxTokens = 32000 }: TextRequest) {
      const response = await client.chat.completions.create({
        model: env.openaiModel(),
        max_completion_tokens: maxTokens,
        messages: [{ role: "system", content: system }, ...messages],
      });
      const choice = response.choices[0];
      return assertCompleteAnswer(choice?.message?.content?.trim() ?? "", choice?.finish_reason === "length");
    },
  };
}
