import { logger } from "@repo/core";

interface ShutdownOptions {
  exit?: (code: number) => void;
  /** Exit anyway when the clean-up takes longer. `docker stop` kills the process after 10 seconds. */
  timeLimitMs?: number;
}

/** Returns a function that cleans up and exits. Only the first call has an effect. */
export function createShutdown(cleanUp: () => Promise<void>, options: ShutdownOptions = {}) {
  const { exit = process.exit, timeLimitMs = 4000 } = options;
  let started = false;

  return async (exitCode: number) => {
    if (started) {
      return;
    }
    started = true;

    const timer = setTimeout(() => {
      logger.warn("Shutdown took too long, exiting anyway");
      exit(1);
    }, timeLimitMs);

    let finalCode = exitCode;
    try {
      await cleanUp();
    } catch (error) {
      logger.error(error, "Shutdown failed");
      finalCode = 1;
    }
    clearTimeout(timer);
    exit(finalCode);
  };
}
