import { input } from "@inquirer/prompts";
import { isHttpUrl, required } from "../cli/validators.js";
import { resolveLocalLlm, storeLocalLlm } from "../db/settingsRepository.js";

const DEFAULT_URL = "http://host.docker.internal:11434/v1";

async function askUrl(): Promise<string> {
  console.log("\nℹ️  From Docker, your own machine is host.docker.internal, not localhost.\n");
  const url = await input({
    message: "Local LLM URL (OpenAI-compatible, usually ends with /v1):",
    default: DEFAULT_URL,
    validate: isHttpUrl,
  });
  return url.trim();
}

async function askModel(): Promise<string> {
  return (await input({ message: "Model name, as known by the server (e.g. the name in `ollama list`):", validate: required })).trim();
}

/** Asks for the missing local LLM settings and stores them. */
export async function askLocalLlm(): Promise<void> {
  const current = await resolveLocalLlm();
  if (current.baseUrl && current.model) return;

  const baseUrl = current.baseUrl ?? (await askUrl());
  const model = current.model ?? (await askModel());
  await storeLocalLlm({ baseUrl, model });
}
