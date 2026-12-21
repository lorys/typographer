import type { Article } from "../db/types.js";

export function aboutToPublishMessage(article: Article): { subject: string; text: string } {
  return {
    subject: `About to publish: ${article.title}`,
    text: [
      `A new article is ready and will be published on ${article.publishAt?.toUTCString()}.`,
      "",
      `Title: ${article.title}`,
      `What it's about: ${article.summary}`,
      `Tags: ${article.tags?.join(", ")}`,
      "",
      `To cancel it: node dist/index.js --cancel ${article._id}`,
    ].join("\n"),
  };
}

export function publishedMessage(article: Article): { subject: string; text: string } {
  return {
    subject: `Published: ${article.title}`,
    text: `"${article.title}" has been published successfully.\n\n${article.summary}`,
  };
}

export function publishFailedMessage(article: Article): { subject: string; text: string } {
  return {
    subject: `Publication failed: ${article.title}`,
    text: `"${article.title}" could not be delivered to the webhook after ${article.attempts} attempts.\n\nLast error: ${article.lastError}`,
  };
}

export function writingFailedMessage(error: string): { subject: string; text: string } {
  return { subject: "Article writing failed", text: `The editorial team could not produce an article.\n\nError: ${error}` };
}
