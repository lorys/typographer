import OpenAI from "openai";
import type { LocalLlmConfig } from "../config/llmConfig.js";
import { createQueue } from "../utils/queue.js";
import { MINUTE_MS } from "../utils/time.js";
import { assertCompleteAnswer, type TextGenerator, type TextRequest } from "./types.js";

const ANSWER_TIMEOUT_MS = 60 * MINUTE_MS;

/** A local server usually runs one generation at a time, so all requests share one queue. */
const enqueue = createQueue();

/** Some servers leave the reasoning of "thinking" models in the answer. */
function stripReasoning(text: string): string {
  return text.replace(/^\s*<think>[\s\S]*?<\/think>/, "").trim();
}

/** Talks to any OpenAI-compatible server: Ollama, LM Studio, llama.cpp, vLLM... */
export function createLocalGenerator({ baseUrl, model, apiKey }: LocalLlmConfig): TextGenerator {
  // The SDK requires a key, but most local servers ignore it. The null values stop it
  // from sending OPENAI_ORG_ID / OPENAI_PROJECT_ID to the local server.
  const client = new OpenAI({ baseURL: baseUrl, apiKey: apiKey ?? "local", organization: null, project: null });

  async function generate({ system, messages, maxTokens }: TextRequest): Promise<string> {
    // Streamed because Node drops a connection that stays silent for 5 minutes, which slow models can exceed.
    const stream = await client.chat.completions.create(
      {
        model,
        // Without an explicit limit, the server uses what is left of its context window.
        max_tokens: maxTokens,
        messages: [{ role: "system", content: system }, ...messages],
        stream: true,
      },
      { signal: AbortSignal.timeout(ANSWER_TIMEOUT_MS) },
    );

    let text = "";
    let finishReason: string | null = null;
    for await (const chunk of stream) {
      const choice = chunk.choices[0];
      text += choice?.delta?.content ?? "";
      finishReason = choice?.finish_reason ?? finishReason;
    }
    // The SDK ends an aborted stream silently, so a missing finish reason means a partial answer.
    if (!finishReason) throw new Error("The local LLM stopped before finishing its answer (timeout or lost connection).");
    return assertCompleteAnswer(stripReasoning(text), finishReason === "length");
  }

  return { generateText: (request) => enqueue(() => generate(request)) };
}
