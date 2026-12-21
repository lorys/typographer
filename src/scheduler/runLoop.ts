import { logger } from "../utils/logger.js";
import { MINUTE_MS } from "../utils/time.js";
import { publishDueArticles } from "./publishDueArticles.js";
import { startWritingDueArticles } from "./startWritingDueArticles.js";

async function tick(): Promise<void> {
  const now = new Date();
  try {
    await startWritingDueArticles(now);
    await publishDueArticles(now);
  } catch (error) {
    logger.error("Scheduler tick failed", error);
  }
}

/** Runs a tick every minute. Uses setTimeout chaining so ticks never overlap. */
export function runLoop(): void {
  const loop = async () => {
    await tick();
    setTimeout(loop, MINUTE_MS);
  };
  void loop();
}
