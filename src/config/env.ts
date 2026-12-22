/** Reads an environment variable, returning undefined when it is empty. */
export function readEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

/** Reads an environment variable, failing loudly when it is missing. */
export function requireEnv(name: string): string {
  const value = readEnv(name);
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export const env = {
  timezone: () => readEnv("TZ") ?? "UTC",
  mongoUri: () => requireEnv("MONGO_URI"),
  mongoDbName: () => readEnv("MONGO_DB_NAME") ?? "typographer",
  llmProvider: () => readEnv("LLM_PROVIDER"),
  localLlmUrl: () => readEnv("LOCAL_LLM_URL"),
  localLlmModel: () => readEnv("LOCAL_LLM_MODEL"),
  localLlmKey: () => readEnv("LOCAL_LLM_KEY"),
  anthropicModel: () => readEnv("ANTHROPIC_MODEL") ?? "claude-haiku-5-5",
  openaiModel: () => readEnv("OPENAI_MODEL") ?? "gpt-6-luna",
  openaiImageModel: () => readEnv("OPENAI_IMAGE_MODEL") ?? "gpt-image-2.6-flare",
  openaiImageQuality: () => (readEnv("OPENAI_IMAGE_QUALITY") ?? "low") as "low" | "medium" | "high",
};
