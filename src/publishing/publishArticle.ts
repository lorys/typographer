import { ObjectId } from "mongodb";
import { updateArticle } from "../db/articlesRepository.js";
import { profilesCollection } from "../db/collections.js";
import type { Article } from "../db/types.js";
import { publishedMessage, publishFailedMessage } from "../notifications/messages.js";
import { notifyProfile } from "../notifications/notifyProfile.js";
import { logger } from "../utils/logger.js";
import { addMs, MINUTE_MS } from "../utils/time.js";
import { buildWebhookPayload } from "./buildWebhookPayload.js";
import { sendWebhook } from "./sendWebhook.js";

const MAX_ATTEMPTS = 10;
const RETRY_DELAY_MS = 15 * MINUTE_MS;

/** Delivers a claimed ("publishing") article to its profile's webhook, retrying later on failure. */
export async function publishArticle(article: Article): Promise<void> {
  const articleId = article._id as ObjectId;
  const profile = await profilesCollection().findOne({ _id: article.profileId });
  if (!profile) {
    await updateArticle(articleId, { status: "failed", lastError: "Profile no longer exists." });
    return;
  }

  const attempts = article.attempts + 1;
  try {
    await sendWebhook(profile.webhookUrl, profile.webhookSecret, buildWebhookPayload(article));
    await updateArticle(articleId, { status: "published", attempts, publishedAt: new Date() });
    logger.info(`[${profile.name}] Published "${article.title}".`);
    const message = publishedMessage(article);
    await notifyProfile(profile, message.subject, message.text);
  } catch (error) {
    const lastError = error instanceof Error ? error.message : String(error);
    if (attempts >= MAX_ATTEMPTS) {
      await updateArticle(articleId, { status: "failed", attempts, lastError });
      logger.error(`[${profile.name}] Giving up on "${article.title}" after ${attempts} attempts`, lastError);
      const message = publishFailedMessage({ ...article, attempts, lastError });
      await notifyProfile(profile, message.subject, message.text);
      return;
    }
    const nextAttemptAt = addMs(new Date(), RETRY_DELAY_MS);
    await updateArticle(articleId, { status: "scheduled", attempts, lastError, nextAttemptAt });
    logger.warn(`[${profile.name}] Webhook failed (attempt ${attempts}/${MAX_ATTEMPTS}): ${lastError}`);
  }
}
