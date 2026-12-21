function stamp(): string {
  return new Date().toISOString();
}

export const logger = {
  info: (message: string) => console.log(`[${stamp()}] ${message}`),
  warn: (message: string) => console.warn(`[${stamp()}] WARN ${message}`),
  error: (message: string, error?: unknown) =>
    console.error(`[${stamp()}] ERROR ${message}`, error instanceof Error ? error.message : error ?? ""),
};
