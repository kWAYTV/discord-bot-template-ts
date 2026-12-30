import type { PrefixResolver } from "@repo/core";
import { logger } from "@repo/core";
import { getGuildPrefix, setGuildPrefix } from "@repo/db";
import { env } from "../../env.ts";

const READ_TIME_LIMIT_MS = 2000;
const ERROR_LOG_INTERVAL_MS = 60_000;

/**
 * Custom prefix per guild (`undefined` = uses the default), cached so that
 * prefix resolution doesn't hit the database on every message. Holds promises
 * so that simultaneous messages share one read.
 */
const customPrefixes = new Map<string, Promise<string | undefined>>();
let lastErrorLogAt = Number.NEGATIVE_INFINITY;

function readCustomPrefix(guildId: string): Promise<string | undefined> {
  const cached = customPrefixes.get(guildId);
  if (cached) {
    return cached;
  }

  const read = getGuildPrefix(guildId).catch((error: unknown) => {
    if (customPrefixes.get(guildId) === read) {
      customPrefixes.delete(guildId);
    }
    throw error;
  });
  customPrefixes.set(guildId, read);
  return read;
}

async function withTimeLimit<Value>(promise: Promise<Value>): Promise<Value> {
  const limit = Promise.withResolvers<never>();
  const timer = setTimeout(() => limit.reject(new Error("The database did not answer in time")), READ_TIME_LIMIT_MS);
  try {
    return await Promise.race([promise, limit.promise]);
  } finally {
    clearTimeout(timer);
  }
}

/** The prefix of a guild. Fails when the database does. */
export async function getCurrentPrefix(guildId: string): Promise<string> {
  return (await readCustomPrefix(guildId)) ?? env.DEFAULT_PREFIX;
}

/** Like `getCurrentPrefix`, but uses the default prefix while the database is down so that commands keep working. */
export const resolveGuildPrefix: PrefixResolver = async (guildId) => {
  if (!guildId) {
    return env.DEFAULT_PREFIX;
  }
  try {
    return await withTimeLimit(getCurrentPrefix(guildId));
  } catch (error) {
    if (Date.now() - lastErrorLogAt >= ERROR_LOG_INTERVAL_MS) {
      lastErrorLogAt = Date.now();
      logger.error(error, "Could not read the server prefix, using the default prefix");
    }
    return env.DEFAULT_PREFIX;
  }
};

export async function updateGuildPrefix(guildId: string, prefix: string): Promise<void> {
  await setGuildPrefix(guildId, prefix);
  customPrefixes.set(guildId, Promise.resolve(prefix));
}

export function forgetGuildPrefix(guildId: string): void {
  customPrefixes.delete(guildId);
}
