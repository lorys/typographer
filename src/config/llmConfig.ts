export const LLM_PROVIDERS = ["cloud", "local"] as const;
export type LlmProvider = (typeof LLM_PROVIDERS)[number];

/** Claude and ChatGPT working together. */
export interface CloudLlmConfig {
  provider: "cloud";
  anthropicKey: string;
  openaiKey: string;
}

/** One model on an OpenAI-compatible local server playing every agent. */
export interface LocalLlmConfig {
  provider: "local";
  baseUrl: string;
  model: string;
  apiKey?: string;
}

export type LlmConfig = CloudLlmConfig | LocalLlmConfig;

export function parseLlmProvider(value: string): LlmProvider {
  const provider = LLM_PROVIDERS.find((candidate) => candidate === value);
  if (!provider) throw new Error(`LLM_PROVIDER must be one of: ${LLM_PROVIDERS.join(", ")} (got "${value}").`);
  return provider;
}
