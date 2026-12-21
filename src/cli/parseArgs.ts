export type Command = { kind: "run" } | { kind: "add-profile" } | { kind: "cancel"; articleId: string };

export function parseArgs(argv: string[]): Command {
  if (argv.includes("--add-profile")) return { kind: "add-profile" };
  const cancelIndex = argv.indexOf("--cancel");
  if (cancelIndex !== -1) {
    const articleId = argv[cancelIndex + 1];
    if (!articleId) throw new Error("Usage: --cancel <articleId>");
    return { kind: "cancel", articleId };
  }
  return { kind: "run" };
}
