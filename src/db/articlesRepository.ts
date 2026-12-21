import { ObjectId } from "mongodb";
import { articlesCollection } from "./collections.js";
import type { Article, Profile } from "./types.js";

export async function createDraftArticle(profile: Profile): Promise<ObjectId> {
  const result = await articlesCollection().insertOne({
    profileId: profile._id!,
    profileName: profile.name,
    status: "drafting",
    style: profile.style,
    conversation: [],
    attempts: 0,
    createdAt: new Date(),
  });
  return result.insertedId;
}

export async function updateArticle(id: ObjectId, fields: Partial<Article>): Promise<void> {
  await articlesCollection().updateOne({ _id: id }, { $set: fields });
}

export async function findRecentTitles(profileId: ObjectId, limit = 20): Promise<string[]> {
  const articles = await articlesCollection()
    .find({ profileId, title: { $exists: true } }, { projection: { title: 1 } })
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray();
  return articles.map((article) => article.title!).filter(Boolean);
}

/** Atomically moves one due article from "scheduled" to "publishing" and returns it. */
export function claimDueArticle(now: Date): Promise<Article | null> {
  return articlesCollection().findOneAndUpdate(
    { status: "scheduled", nextAttemptAt: { $lte: now } },
    { $set: { status: "publishing" } },
    { sort: { nextAttemptAt: 1 }, returnDocument: "after" },
  );
}

export async function cancelScheduledArticle(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;
  const result = await articlesCollection().updateOne(
    { _id: new ObjectId(id), status: "scheduled" },
    { $set: { status: "cancelled" } },
  );
  return result.modifiedCount === 1;
}

/** Repairs state left behind by a crash or restart. */
export async function recoverInterruptedArticles(): Promise<void> {
  await articlesCollection().updateMany({ status: "publishing" }, { $set: { status: "scheduled" } });
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  await articlesCollection().updateMany(
    { status: "drafting", createdAt: { $lt: oneHourAgo } },
    { $set: { status: "failed", lastError: "Interrupted while drafting." } },
  );
}
