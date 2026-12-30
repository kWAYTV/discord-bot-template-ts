import { databaseEnvSchema } from "@repo/db/env-schema";
import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export const env = createEnv({
  server: {
    ...databaseEnvSchema,
    DISCORD_TOKEN: z.string().min(1),
    DEFAULT_PREFIX: z.string().min(1).default("!"),
    DEV_GLOBAL_COMMANDS: z.stringbool().default(false),
    DEV_GUILD_ID: z.string().min(1).optional(),
    LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error", "fatal", "silent"]).default("info"),
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
});
