import type { BotOptions } from "@repo/core";
import { logger } from "@repo/core";
import type { env } from "./env.ts";

type CommandTargetEnv = Pick<typeof env, "DEV_GLOBAL_COMMANDS" | "DEV_GUILD_ID" | "NODE_ENV">;

/** Production commands are global. Development must never replace them by accident. */
export function getCommandTarget(settings: CommandTargetEnv): Pick<BotOptions, "commandGuildId" | "deployCommands"> {
  const { DEV_GLOBAL_COMMANDS, DEV_GUILD_ID, NODE_ENV } = settings;

  if (NODE_ENV === "production") {
    if (DEV_GUILD_ID) {
      logger.warn("DEV_GUILD_ID is ignored in production, slash commands are deployed globally");
    }
    return { deployCommands: true };
  }
  if (DEV_GUILD_ID) {
    return { deployCommands: true, commandGuildId: DEV_GUILD_ID };
  }
  if (!DEV_GLOBAL_COMMANDS) {
    logger.warn(
      "Slash commands were not deployed. Set DEV_GUILD_ID to deploy them to your test server, or NODE_ENV=production to deploy them globally"
    );
  }
  return { deployCommands: DEV_GLOBAL_COMMANDS };
}
