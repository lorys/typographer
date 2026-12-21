import type { Article } from "../db/types.js";

export interface WebhookPayload {
  event: "article.published";
  profile: string;
  article: {
    id: string;
    title: string;
    slug: string;
    summary: string;
    tags: string[];
    style: string;
    markdown: string;
    html: string;
    image: { base64: string; mimeType: string; alt: string } | null;
    createdAt: string;
    publishAt: string;
  };
}

export function buildWebhookPayload(article: Article): WebhookPayload {
  return {
    event: "article.published",
    profile: article.profileName,
    article: {
      id: String(article._id),
      title: article.title ?? "",
      slug: article.slug ?? "",
      summary: article.summary ?? "",
      tags: article.tags ?? [],
      style: article.style,
      markdown: article.markdown ?? "",
      html: article.html ?? "",
      image: article.image ?? null,
      createdAt: article.createdAt.toISOString(),
      publishAt: (article.publishAt ?? new Date()).toISOString(),
    },
  };
}
