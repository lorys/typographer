import { createDraftArticle, findRecentTitles, updateArticle } from "../db/articlesRepository.js";
import { resolveApiKeys } from "../db/settingsRepository.js";
import type { Article, ArticleImage, Profile } from "../db/types.js";
import { createTextGenerator } from "../llm/createTextGenerator.js";
import { generateImage } from "../llm/imageGenerator.js";
import { aboutToPublishMessage, writingFailedMessage } from "../notifications/messages.js";
import { notifyProfile } from "../notifications/notifyProfile.js";
import { logger } from "../utils/logger.js";
import { markdownToHtml, stripLeadingTitle } from "../utils/markdown.js";
import { slugify } from "../utils/slugify.js";
import { addMs, HOUR_MS } from "../utils/time.js";
import { runEditorialMeeting } from "./runEditorialMeeting.js";

export const PUBLISH_DELAY_MS = 2 * HOUR_MS;

async function createCoverImage(openaiKey: string | undefined, prompt: string, alt: string): Promise<ArticleImage | null> {
  if (!openaiKey) return null;
  try {
    return { ...(await generateImage(openaiKey, prompt)), alt };
  } catch (error) {
    logger.error("Image generation failed, publishing without image", error);
    return null;
  }
}

/** Runs the editorial team for a profile and schedules the resulting article for publication. */
export async function writeArticle(profile: Profile): Promise<void> {
  const articleId = await createDraftArticle(profile);
  logger.info(`[${profile.name}] Editorial meeting started (article ${articleId}).`);

  try {
    const keys = await resolveApiKeys();
    const generator = createTextGenerator(profile.provider, keys);
    const recentTitles = await findRecentTitles(profile._id!);
    const result = await runEditorialMeeting(generator, profile, recentTitles);

    const image = profile.withImages
      ? await createCoverImage(keys.openaiKey, result.metadata.imagePrompt, result.metadata.imageAlt)
      : null;
    const markdown = stripLeadingTitle(result.markdown);
    const publishAt = addMs(new Date(), PUBLISH_DELAY_MS);

    const fields: Partial<Article> = {
      status: "scheduled",
      topic: result.brief.topic,
      title: result.metadata.title,
      slug: slugify(result.metadata.title),
      summary: result.metadata.summary,
      tags: result.metadata.tags,
      markdown,
      html: markdownToHtml(markdown),
      image,
      approvedByCopyEditor: result.approvedByCopyEditor,
      conversation: result.conversation,
      publishAt,
      nextAttemptAt: publishAt,
    };
    await updateArticle(articleId, fields);
    logger.info(`[${profile.name}] "${fields.title}" scheduled for ${publishAt.toISOString()}.`);

    const message = aboutToPublishMessage({ ...(fields as Article), _id: articleId });
    await notifyProfile(profile, message.subject, message.text);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    await updateArticle(articleId, { status: "failed", lastError: reason });
    logger.error(`[${profile.name}] Article writing failed`, error);
    const message = writingFailedMessage(reason);
    await notifyProfile(profile, message.subject, message.text);
  }
}
