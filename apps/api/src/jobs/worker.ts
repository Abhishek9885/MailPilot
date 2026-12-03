import { prisma } from "../database.js";
import { apiEnvironment } from "../environment.js";
import { logger } from "../logger.js";
import { startBackgroundWorkerRuntime } from "./worker-runtime.js";

const runtime = startBackgroundWorkerRuntime({
  prisma,
  redisUrl: apiEnvironment.REDIS_URL,
  logger
});

let shuttingDown: Promise<void> | null = null;

async function shutdown(reason: string, exitCode = 0): Promise<void> {
  if (shuttingDown) return shuttingDown;
  shuttingDown = (async () => {
    logger.info({ reason }, "jobs.worker_shutdown_started");
    const forceExit = setTimeout(() => {
      logger.fatal({ reason }, "jobs.worker_shutdown_timeout");
      process.exit(1);
    }, 15_000);
    forceExit.unref();
    await runtime.stop();
    try {
      await prisma.$disconnect();
    } catch (error: unknown) {
      logger.warn({ resource: "database", errorType: error instanceof Error ? error.name : "UnknownError" }, "jobs.shutdown_step_failed");
    }
    clearTimeout(forceExit);
    process.exitCode = exitCode;
    logger.info({ reason }, "jobs.worker_shutdown_completed");
  })();
  return shuttingDown;
}

process.on("SIGINT", () => { void shutdown("SIGINT"); });
process.on("SIGTERM", () => { void shutdown("SIGTERM"); });
process.on("uncaughtException", (error) => {
  logger.fatal({ errorType: error.name }, "jobs.worker_uncaught_exception");
  void shutdown("uncaughtException", 1);
});
process.on("unhandledRejection", (reason) => {
  logger.fatal({ reasonType: reason instanceof Error ? reason.name : typeof reason }, "jobs.worker_unhandled_rejection");
  void shutdown("unhandledRejection", 1);
});