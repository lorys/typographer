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
  anthropicModel: () => readEnv("ANTHROPIC_MODEL") ?? "claude-opus-5-5",
  openaiModel: () => readEnv("OPENAI_MODEL") ?? "gpt-5.5",
  openaiImageModel: () => readEnv("OPENAI_IMAGE_MODEL") ?? "gpt-image-2",
};
