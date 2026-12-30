// First, so that every wrong setting is reported at once.
import "./env.ts";
import { createBot, logger } from "@repo/core";
import { closeDb } from "@repo/db";
import { GatewayIntentBits } from "discord.js";
import { getCommandTarget } from "./command-target.ts";
import { env } from "./env.ts";
import { generalFeature } from "./features/general/general.feature.ts";
import { resolveGuildPrefix } from "./features/guild-settings/guild-prefix.ts";
import { guildSettingsFeature } from "./features/guild-settings/guild-settings.feature.ts";
import { createShutdown } from "./shutdown.ts";

const bot = createBot({
  token: env.DISCORD_TOKEN,
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
  features: [generalFeature, guildSettingsFeature],
  ...getCommandTarget(env),
  resolvePrefix: resolveGuildPrefix,
  onFatal: () => shutdown(1),
});

const shutdown = createShutdown(async () => {
  await bot.stop();
  await closeDb();
});
process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

try {
  await bot.start();
} catch (error) {
  logger.fatal(error, "Failed to start bot");
  process.exit(1);
}
