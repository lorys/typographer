import { readEnv } from "../config/env.js";
import { settingsCollection } from "./collections.js";

const API_KEYS_ID = "apiKeys";

export interface ApiKeys {
  anthropicKey?: string;
  openaiKey?: string;
}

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
