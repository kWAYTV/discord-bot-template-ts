import type { LoggerOptions } from "pino";
import { pino, stdSerializers } from "pino";

/** Discord puts the interaction token in the URL. It lets anyone answer the interaction for 15 minutes. */
const INTERACTION_TOKEN = /(?<=\/(?:interactions|webhooks)\/\d+\/)[^/?\s]+/gu;

function serializeError(error: unknown) {
  if (!(error instanceof Error)) {
    return error;
  }
  const serialized: Record<string, unknown> = stdSerializers.err(error);
  for (const [key, value] of Object.entries(serialized)) {
    if (typeof value === "string") {
      serialized[key] = value.replace(INTERACTION_TOKEN, "[redacted]");
    }
  }
  return serialized;
}

export function loggerOptions({ LOG_LEVEL = "", NODE_ENV }: NodeJS.ProcessEnv): LoggerOptions {
  return {
    level: Object.hasOwn(pino.levels.values, LOG_LEVEL) || LOG_LEVEL === "silent" ? LOG_LEVEL : "info",
    serializers: { err: serializeError },
    transport:
      NODE_ENV === "production"
        ? undefined
        : {
            target: "pino-pretty",
            options: {
              colorize: true,
              translateTime: "HH:MM:ss Z",
              ignore: "pid,hostname",
            },
          },
  };
}

export const logger = pino(loggerOptions(process.env));
