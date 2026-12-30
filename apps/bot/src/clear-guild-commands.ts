import { logger } from "@repo/core";
import type { RESTGetCurrentApplicationResult } from "discord.js";
import { REST, Routes } from "discord.js";
import { env } from "./env.ts";

/** Removes the commands that development deployed to one server. Global commands stay. */
const guildId = process.argv[2] ?? env.DEV_GUILD_ID;

if (guildId) {
  const rest = new REST().setToken(env.DISCORD_TOKEN);
  const application = (await rest.get(Routes.currentApplication())) as RESTGetCurrentApplicationResult;
  await rest.put(Routes.applicationGuildCommands(application.id, guildId), { body: [] });
  logger.info(`Removed the slash commands of server ${guildId}`);
} else {
  logger.error("Set DEV_GUILD_ID or pass a server ID");
  process.exitCode = 1;
}
