import { claimDueArticle } from "../db/articlesRepository.js";
import { publishArticle } from "../publishing/publishArticle.js";

/** Publishes every article whose publication (or retry) time has come. */
export async function publishDueArticles(now: Date): Promise<void> {
  let article = await claimDueArticle(now);
  while (article) {
    await publishArticle(article);
    article = await claimDueArticle(now);
  }
}
