import { readEnv } from "../config/env.js";

export function isMailerConfigured(): boolean {
  return Boolean(readEnv("SMTP_HOST") && readEnv("SMTP_FROM"));
}
