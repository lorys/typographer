import { checkbox, number } from "@inquirer/prompts";
import { env } from "../config/env.js";
import type { WeeklySchedule } from "../db/types.js";
import { DAY_NAMES } from "../utils/time.js";

export async function askSchedule(): Promise<WeeklySchedule> {
  const days = await checkbox({
    message: "On which days should an article be written?",
    choices: DAY_NAMES.map((name, index) => ({ name, value: index })),
    required: true,
  });
  const hour = await number({
    message: `At what hour (0-23, timezone: ${env.timezone()})?`,
    min: 0,
    max: 23,
    step: 1,
    required: true,
  });
  return { days, hour: hour! };
}

export function describeSchedule(schedule: WeeklySchedule): string {
  const days = schedule.days.map((day) => DAY_NAMES[day]).join(", ");
  return `${days} at ${String(schedule.hour).padStart(2, "0")}:00`;
}
