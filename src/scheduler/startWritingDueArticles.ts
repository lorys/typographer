import { claimScheduleSlot, listProfiles } from "../db/profilesRepository.js";
import type { Profile } from "../db/types.js";
import { writeArticle } from "../pipeline/writeArticle.js";
import { logger } from "../utils/logger.js";
import { localTimeParts } from "../utils/time.js";

const runningProfiles = new Set<string>();

function isDue(profile: Profile, now: Date): boolean {
  const { weekday, hour } = localTimeParts(now);
  return profile.schedule.days.includes(weekday) && profile.schedule.hour === hour;
}

/** Starts (without awaiting) the editorial team of every profile whose slot is now. */
export async function startWritingDueArticles(now: Date): Promise<void> {
  const { slot } = localTimeParts(now);
  for (const profile of await listProfiles()) {
    const id = String(profile._id);
    if (!isDue(profile, now) || runningProfiles.has(id)) continue;
    if (!(await claimScheduleSlot(profile._id!, slot))) continue;

    runningProfiles.add(id);
    writeArticle(profile)
      .catch((error) => logger.error(`[${profile.name}] Unexpected writing error`, error))
      .finally(() => runningProfiles.delete(id));
  }
}
