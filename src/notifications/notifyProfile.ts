import type { Profile } from "../db/types.js";
import { logger } from "../utils/logger.js";
import { isMailerConfigured } from "./isMailerConfigured.js";
import { sendEmail } from "./sendEmail.js";

/** Emails the profile's alert address. Silently skipped when alerts or SMTP are not configured; never throws. */
export async function notifyProfile(profile: Pick<Profile, "name" | "alertEmail">, subject: string, text: string) {
  if (!profile.alertEmail) return;
  if (!isMailerConfigured()) {
    logger.warn(`[${profile.name}] Email alert skipped: SMTP is not configured.`);
    return;
  }
  try {
    await sendEmail(profile.alertEmail, `[Typographer · ${profile.name}] ${subject}`, text);
  } catch (error) {
    logger.error(`[${profile.name}] Could not send email alert`, error);
  }
}
