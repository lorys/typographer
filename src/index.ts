import { parseArgs } from "./cli/parseArgs.js";
import { cancelScheduledArticle, recoverInterruptedArticles } from "./db/articlesRepository.js";
import { closeDatabase, connectDatabase } from "./db/client.js";
import { ensureIndexes } from "./db/collections.js";
import { countProfiles } from "./db/profilesRepository.js";
import { runLoop } from "./scheduler/runLoop.js";
import { runSetup } from "./setup/runSetup.js";
import { logger } from "./utils/logger.js";

function ensureInteractiveTerminal(): void {
  if (process.stdin.isTTY) return;
  logger.error("Setup needs an interactive terminal. Run the container with `docker run -it ...` (or `docker compose run`).");
  process.exit(1);
}

async function main(): Promise<void> {
  const command = parseArgs(process.argv.slice(2));
  await connectDatabase();
  await ensureIndexes();

  if (command.kind === "add-profile") {
    ensureInteractiveTerminal();
    await runSetup();
    await closeDatabase();
    return;
  }

  if (command.kind === "cancel") {
    const cancelled = await cancelScheduledArticle(command.articleId);
    console.log(cancelled ? "Article cancelled." : "No scheduled article found with this id.");
    await closeDatabase();
    return;
  }

  if ((await countProfiles()) === 0) {
    logger.info("No profile found: starting the first setup.");
    ensureInteractiveTerminal();
    await runSetup();
  }

  await recoverInterruptedArticles();
  logger.info(`Typographer is running (timezone: ${process.env.TZ || "UTC"}).`);
  runLoop();
}

main().catch(async (error) => {
  // Ctrl+C during a prompt
  if (error instanceof Error && error.name === "ExitPromptError") {
    console.log("\nSetup aborted.");
  } else {
    logger.error("Fatal error", error);
    process.exitCode = 1;
  }
  await closeDatabase();
});
