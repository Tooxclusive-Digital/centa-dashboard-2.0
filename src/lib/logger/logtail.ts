import { Logtail } from "@logtail/node";

/** The parts of the Better Stack logger the app uses. */
type AppLogger = {
  error(message: string, context?: Record<string, unknown>): unknown;
  warn(message: string, context?: Record<string, unknown>): unknown;
  info(message: string, context?: Record<string, unknown>): unknown;
  flush(): Promise<unknown>;
};

/**
 * Without LOGTAIL_SOURCE_TOKEN (CI builds, local setups) logs go to the
 * console. Throwing here broke any build or request that loaded this file.
 */
const consoleLogger: AppLogger = {
  error: (message, context) => console.error(message, context ?? ""),
  warn: (message, context) => console.warn(message, context ?? ""),
  info: (message, context) => console.info(message, context ?? ""),
  flush: async () => undefined,
};

const token = process.env.LOGTAIL_SOURCE_TOKEN;

export const logtail: AppLogger = token
  ? new Logtail(token, {
      endpoint: process.env.LOGTAIL_INGEST_HOST, // undefined uses the default
    })
  : consoleLogger;
