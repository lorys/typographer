import type { ObjectId } from "mongodb";
import { updateArticle } from "../db/articlesRepository.js";
import { findProfileById } from "../db/profilesRepository.js";
import type { Article, Profile } from "../db/types.js";
import { publishedMessage, publishFailedMessage } from "../notifications/messages.js";
import { notifyProfile } from "../notifications/notifyProfile.js";
import { logger } from "../utils/logger.js";
import { addMs, MINUTE_MS } from "../utils/time.js";
import { buildWebhookPayload } from "./buildWebhookPayload.js";
import { sendWebhook } from "./sendWebhook.js";

const MAX_ATTEMPTS = 10;
const RETRY_DELAY_MS = 15 * MINUTE_MS;

/** Returns the delivery error message, or undefined when the webhook accepted the article. */
async function deliver(profile: Profile, article: Article): Promise<string | undefined> {
  try {
    await sendWebhook(profile.webhookUrl, profile.webhookSecret, buildWebhookPayload(article));
    return undefined;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

async function markPublished(profile: Profile, article: Article, attempts: number): Promise<void> {
  await updateArticle(article._id as ObjectId, { status: "published", attempts, publishedAt: new Date() });
  logger.info(`[${profile.name}] Published "${article.title}".`);
  const message = publishedMessage(article);
  await notifyProfile(profile, message.subject, message.text);
}

async function markDeliveryFailed(profile: Profile, article: Article, attempts: number, lastError: string) {
  const articleId = article._id as ObjectId;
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

/** Delivers a claimed ("publishing") article to its profile's webhook, retrying later on failure. */
export async function publishArticle(article: Article): Promise<void> {
  const profile = await findProfileById(article.profileId);
  if (!profile) {
    await updateArticle(article._id as ObjectId, { status: "failed", lastError: "Profile no longer exists." });
    return;
  }

  const attempts = article.attempts + 1;
  const error = await deliver(profile, article);
  if (error) await markDeliveryFailed(profile, article, attempts, error);
  else await markPublished(profile, article, attempts);
}
