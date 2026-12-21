export const MINUTE_MS = 60 * 1000;
export const HOUR_MS = 60 * MINUTE_MS;

export function addMs(date: Date, ms: number): Date {
  return new Date(date.getTime() + ms);
}

/** Weekday (0 = Sunday), hour and slot key of a date, in the process timezone (TZ env var). */
export function localTimeParts(date: Date): { weekday: number; hour: number; slot: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: process.env.TZ || "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
    weekday: "short",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const hour = Number(get("hour"));
  return {
    weekday: weekdays.indexOf(get("weekday")),
    hour,
    slot: `${get("year")}-${get("month")}-${get("day")}T${String(hour).padStart(2, "0")}`,
  };
}
