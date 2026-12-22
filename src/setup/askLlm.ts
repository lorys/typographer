import { select } from "@inquirer/prompts";
import type { LlmProvider } from "../config/llmConfig.js";
import { resolveLlmProvider, storeLlmProvider } from "../db/settingsRepository.js";
import { askApiKeys } from "./askApiKeys.js";
import { askLocalLlm } from "./askLocalLlm.js";

async function askProvider(): Promise<LlmProvider> {
  return select<LlmProvider>({
    message: "Which AI should write the articles? (applies to all profiles)",
    choices: [
      { name: "Claude + ChatGPT", value: "cloud", description: "Needs an Anthropic and an OpenAI API key." },
      {
        name: "Local LLM",
        value: "local",
        description: "Ollama, LM Studio, llama.cpp, vLLM... No API key, no cover images.",
      },
    ],
  });
}

/** Asks which LLM to use (unless already chosen), then for whatever that choice still needs. */
export async function askLlm(): Promise<LlmProvider> {
  const provider = (await resolveLlmProvider()) ?? (await askProvider());
  if (provider === "local") await askLocalLlm();
  else await askApiKeys();
  await storeLlmProvider(provider);
  return provider;
}
