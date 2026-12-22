import { env, readEnv } from "../config/env.js";
import { parseLlmProvider, type LlmConfig, type LlmProvider, type LocalLlmConfig } from "../config/llmConfig.js";
import { settingsCollection } from "./collections.js";

const API_KEYS_ID = "apiKeys";
const LLM_ID = "llm";

export interface ApiKeys {
  anthropicKey?: string;
  openaiKey?: string;
}

export type RequiredApiKeys = Required<ApiKeys>;

export async function getStoredApiKeys(): Promise<ApiKeys> {
  const doc = await settingsCollection().findOne({ _id: API_KEYS_ID });
  return { anthropicKey: doc?.anthropicKey, openaiKey: doc?.openaiKey };
}

export async function storeApiKeys(keys: ApiKeys): Promise<void> {
  const update = Object.fromEntries(Object.entries(keys).filter(([, value]) => value));
  if (Object.keys(update).length === 0) return;
  await settingsCollection().updateOne({ _id: API_KEYS_ID }, { $set: update }, { upsert: true });
}

/** Environment variables always win over keys stored in MongoDB. */
export async function resolveApiKeys(): Promise<ApiKeys> {
  const stored = await getStoredApiKeys();
  return {
    anthropicKey: readEnv("ANTHROPIC_KEY") ?? stored.anthropicKey,
    openaiKey: readEnv("OPENAI_KEY") ?? stored.openaiKey,
  };
}

/** Both keys are mandatory with the cloud provider: Claude runs the editorial side, OpenAI writes and draws. */
export async function requireApiKeys(): Promise<RequiredApiKeys> {
  const { anthropicKey, openaiKey } = await resolveApiKeys();
  if (!anthropicKey || !openaiKey) {
    throw new Error("Both ANTHROPIC_KEY and OPENAI_KEY are required. Set them in the environment or run --add-profile.");
  }
  return { anthropicKey, openaiKey };
}

/** The chosen provider, or undefined when it was never chosen. LLM_PROVIDER wins over the stored choice. */
export async function resolveLlmProvider(): Promise<LlmProvider | undefined> {
  const fromEnv = env.llmProvider();
  if (fromEnv) return parseLlmProvider(fromEnv);
  return (await settingsCollection().findOne({ _id: LLM_ID }))?.provider;
}

export async function storeLlmProvider(provider: LlmProvider): Promise<void> {
  await settingsCollection().updateOne({ _id: LLM_ID }, { $set: { provider } }, { upsert: true });
}

export type LocalLlmSettings = Pick<LocalLlmConfig, "baseUrl" | "model">;

/** Environment variables always win over the settings stored in MongoDB. */
export async function resolveLocalLlm(): Promise<Partial<LocalLlmSettings>> {
  const stored = await settingsCollection().findOne({ _id: LLM_ID });
  return {
    baseUrl: env.localLlmUrl() ?? stored?.localUrl,
    model: env.localLlmModel() ?? stored?.localModel,
  };
}

export async function storeLocalLlm({ baseUrl, model }: LocalLlmSettings): Promise<void> {
  await settingsCollection().updateOne(
    { _id: LLM_ID },
    { $set: { localUrl: baseUrl, localModel: model } },
    { upsert: true },
  );
}

/** Everything needed to call the chosen LLM. Installs older than the provider choice use the cloud. */
export async function requireLlmConfig(): Promise<LlmConfig> {
  const provider = (await resolveLlmProvider()) ?? "cloud";
  if (provider === "cloud") return { provider, ...(await requireApiKeys()) };

  const { baseUrl, model } = await resolveLocalLlm();
  if (!baseUrl || !model) {
    throw new Error("LOCAL_LLM_URL and LOCAL_LLM_MODEL are required. Set them in the environment or run --add-profile.");
  }
  return { provider, baseUrl, model, apiKey: env.localLlmKey() };
}
