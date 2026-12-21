import { randomBytes } from "node:crypto";
import { confirm, input, select } from "@inquirer/prompts";
import { findProfileByName, insertProfile } from "../db/profilesRepository.js";
import type { ArticleStyle, Profile } from "../db/types.js";
import type { LlmProvider } from "../llm/types.js";
import { isEmail, isHttpUrl, required } from "../cli/validators.js";
import { isMailerConfigured } from "../notifications/isMailerConfigured.js";
import { askApiKeys } from "./askApiKeys.js";
import { askSchedule, describeSchedule } from "./askSchedule.js";
import { STYLE_DESCRIPTIONS } from "./styleChoices.js";
import type { ApiKeys } from "../db/settingsRepository.js";

async function askProfileName(): Promise<string> {
  return input({
    message: "Profile name (e.g. the website name):",
    validate: async (value) => {
      if (required(value) !== true) return required(value);
      return (await findProfileByName(value.trim())) ? "A profile with this name already exists." : true;
    },
  });
}

async function askProvider(keys: ApiKeys): Promise<LlmProvider> {
  if (keys.anthropicKey && keys.openaiKey) {
    return select({
      message: "Which provider should write the articles?",
      choices: [
        { name: "Anthropic (Claude)", value: "anthropic" as const },
        { name: "OpenAI", value: "openai" as const },
      ],
    });
  }
  return keys.anthropicKey ? "anthropic" : "openai";
}

async function askWithImages(keys: ApiKeys): Promise<boolean> {
  if (!keys.openaiKey) {
    console.log("ℹ️  Image generation needs an OpenAI key: articles will be text only.");
    return false;
  }
  return confirm({ message: "Generate an image for each article? (costs more)", default: false });
}

async function askAlertEmail(): Promise<string | undefined> {
  const wantsAlerts = await confirm({
    message: "Be alerted by email when an article is about to be published and once it is published?",
    default: false,
  });
  if (!wantsAlerts) return undefined;
  if (!isMailerConfigured()) {
    console.warn("⚠️  SMTP_HOST / SMTP_FROM are not set: no email will be sent until they are configured.");
  }
  return (await input({ message: "Email address:", validate: isEmail })).trim();
}

async function askStyle(): Promise<ArticleStyle> {
  return select({
    message: "Which style of article?",
    choices: (Object.keys(STYLE_DESCRIPTIONS) as ArticleStyle[]).map((style) => ({
      name: style[0].toUpperCase() + style.slice(1),
      value: style,
      description: STYLE_DESCRIPTIONS[style],
    })),
  });
}

/** Interactive setup creating a new profile. */
export async function runSetup(): Promise<void> {
  console.log("\n✒️  Typographer — new profile setup\n");

  const name = (await askProfileName()).trim();
  const keys = await askApiKeys();
  const provider = await askProvider(keys);
  const subject = await input({
    message: "Describe the subject in full, along with the goals of these articles:",
    validate: required,
  });
  const webhookUrl = (await input({ message: "Webhook URL that will receive the articles:", validate: isHttpUrl })).trim();
  const withImages = await askWithImages(keys);
  const schedule = await askSchedule();
  const alertEmail = await askAlertEmail();
  const style = await askStyle();

  const profile: Profile = {
    name,
    subject: subject.trim(),
    webhookUrl,
    webhookSecret: randomBytes(32).toString("hex"),
    withImages,
    schedule,
    alertEmail,
    style,
    provider,
    createdAt: new Date(),
  };
  await insertProfile(profile);

  console.log(`\n✅ Profile "${name}" created. Articles will be written ${describeSchedule(schedule)}.`);
  console.log(`🔑 Webhook secret (verify the X-Typographer-Signature header with it):\n   ${profile.webhookSecret}\n`);
}
