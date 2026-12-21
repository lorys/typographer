import type { Collection } from "mongodb";
import { getDatabase } from "./client.js";
import type { Article, Profile, SettingsDocument } from "./types.js";

export const profilesCollection = (): Collection<Profile> => getDatabase().collection<Profile>("profiles");
export const articlesCollection = (): Collection<Article> => getDatabase().collection<Article>("articles");
export const settingsCollection = (): Collection<SettingsDocument> =>
  getDatabase().collection<SettingsDocument>("settings");

export async function ensureIndexes(): Promise<void> {
  await profilesCollection().createIndex({ name: 1 }, { unique: true });
  await articlesCollection().createIndex({ status: 1, nextAttemptAt: 1 });
  await articlesCollection().createIndex({ profileId: 1, createdAt: -1 });
}
