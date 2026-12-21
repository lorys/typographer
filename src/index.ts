import { parseArgs } from "./cli/parseArgs.js";
import { env } from "./config/env.js";
import { cancelScheduledArticle, recoverInterruptedArticles } from "./db/articlesRepository.js";
import { closeDatabase, connectDatabase } from "./db/client.js";
import { ensureIndexes } from "./db/collections.js";
import { countProfiles } from "./db/profilesRepository.js";
import { runLoop } from "./scheduler/runLoop.js";
import { runSetup } from "./setup/runSetup.js";
import { logger } from "./utils/logger.js";
import { assertValidTimezone } from "./utils/time.js";

const ADD_PROFILE_HINT = "docker compose run --rm typographer node dist/index.js --add-profile";

function canPrompt(): boolean {
  return Boolean(process.stdin.isTTY && process.stdout.isTTY);
}

async function addProfile(): Promise<void> {
  if (!canPrompt()) throw new Error(`Setup needs an interactive terminal. Try: ${ADD_PROFILE_HINT}`);
  await runSetup();
}

async function cancel(articleId: string): Promise<void> {
  const cancelled = await cancelScheduledArticle(articleId);
  console.log(cancelled ? "Article cancelled." : "No scheduled article found with this id.");
}

async function run(): Promise<void> {
  if ((await countProfiles()) === 0) {
    if (canPrompt()) {
      logger.info("No profile found: starting the first setup.");
      await runSetup();
    } else {
      // Keep running: profiles are re-read every minute, so one added later is picked up.
      logger.warn(`No profile yet. Create one with: ${ADD_PROFILE_HINT}`);
    }
  }

  await recoverInterruptedArticles();
  logger.info(`Typographer is running (timezone: ${env.timezone()}).`);
  runLoop();
}

function handleShutdownSignals(): void {
  for (const signal of ["SIGTERM", "SIGINT"] as const) {
    process.once(signal, async () => {
      logger.info(`${signal} received, shutting down.`);
      await closeDatabase();
      process.exit(0);
    });
  }
}

async function main(): Promise<void> {
  const command = parseArgs(process.argv.slice(2));
  assertValidTimezone();
  await connectDatabase();
  await ensureIndexes();

  if (command.kind === "add-profile") return addProfile().finally(closeDatabase);
  if (command.kind === "cancel") return cancel(command.articleId).finally(closeDatabase);

  handleShutdownSignals();
  await run();
}

main().catch(async (error) => {
  if (error instanceof Error && error.name === "ExitPromptError") {
    console.log("\nSetup aborted.");
  } else {
    logger.error("Fatal error", error);
    process.exitCode = 1;
  }
  await closeDatabase();
});
