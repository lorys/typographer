import type { ObjectId } from "mongodb";
import { profilesCollection } from "./collections.js";
import type { Profile } from "./types.js";

export const countProfiles = () => profilesCollection().countDocuments();

export const listProfiles = () => profilesCollection().find().toArray();

export const findProfileById = (id: ObjectId) => profilesCollection().findOne({ _id: id });

export const findProfileByName = (name: string) => profilesCollection().findOne({ name });

export async function insertProfile(profile: Profile): Promise<void> {
  await profilesCollection().insertOne(profile);
}

/** Atomically marks a slot as handled. Returns false if it was already claimed. */
export async function claimScheduleSlot(profileId: ObjectId, slot: string): Promise<boolean> {
  const result = await profilesCollection().updateOne(
    { _id: profileId, lastRunSlot: { $ne: slot } },
    { $set: { lastRunSlot: slot } },
  );
  return result.modifiedCount === 1;
}
