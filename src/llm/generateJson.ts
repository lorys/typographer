import type { z } from "zod";
import { parseJsonFromText } from "../utils/parseJson.js";
import type { ChatMessage, TextGenerator } from "./types.js";

/**
 * Asks the model for JSON matching `schema`. On invalid output, retries once,
 * telling the model what went wrong.
 */
export async function generateJson<T>(
  generator: TextGenerator,
  system: string,
  messages: ChatMessage[],
  schema: z.ZodType<T>,
): Promise<T> {
  const jsonSystem = `${system}\n\nAnswer ONLY with a valid JSON object, no prose, no code fences.`;
  let conversation = messages;

  for (let attempt = 1; attempt <= 2; attempt++) {
    const answer = await generator.generateText({ system: jsonSystem, messages: conversation });
    try {
      return schema.parse(parseJsonFromText(answer));
    } catch (error) {
      if (attempt === 2) throw error;
      const reason = error instanceof Error ? error.message : String(error);
      conversation = [
        ...messages,
        { role: "assistant", content: answer },
        { role: "user", content: `Your answer was not valid: ${reason}\nReply again with only the corrected JSON object.` },
      ];
    }
  }
  throw new Error("unreachable");
}
