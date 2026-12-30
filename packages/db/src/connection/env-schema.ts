import { z } from "zod";

/** Also used by the bot, which checks all of its settings at once. */
export const databaseEnvSchema = {
  DATABASE_URL: z.url({ protocol: /^postgres(?:ql)?$/u, error: "Must be a postgresql:// URL" }),
};
