import { createEnv } from "@t3-oss/env-core";
import { databaseEnvSchema } from "./env-schema.ts";

export const env = createEnv({
  server: databaseEnvSchema,
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
});
