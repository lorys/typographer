import { env } from "../config/env.js";

export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const MINUTE_MS = 60 * 1000;
export const HOUR_MS = 60 * MINUTE_MS;

export function addMs(date: Date, ms: number): Date {
  return new Date(date.getTime() + ms);
}

/** Throws when the TZ env var is not a valid IANA timezone. */
export function assertValidTimezone(): void {
  try {
    new Intl.DateTimeFormat("en", { timeZone: env.timezone() });
  } catch {
    throw new Error(`Invalid TZ "${env.timezone()}". Use an IANA name such as Europe/Paris.`);
  }
}

/** Weekday (0 = Sunday), hour and slot key of a date, in the process timezone (TZ env var). */
export function localTimeParts(date: Date): { weekday: number; hour: number; slot: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: env.timezone(),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
    weekday: "short",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  const hour = Number(get("hour"));
  return {
    weekday: DAY_NAMES.findIndex((day) => day.startsWith(get("weekday"))),
    hour,
    slot: `${get("year")}-${get("month")}-${get("day")}T${String(hour).padStart(2, "0")}`,
  };
}
