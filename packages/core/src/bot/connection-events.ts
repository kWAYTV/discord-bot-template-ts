import { Events, GatewayCloseCodes } from "discord.js";
import type { AnyBotEvent, BotEvent } from "../event/bot-event.ts";
import { logger } from "../logger/logger.ts";

const CLOSE_CODE_HELP: Partial<Record<number, string>> = {
  [GatewayCloseCodes.AuthenticationFailed]: "The bot token is not valid. Check DISCORD_TOKEN.",
  [GatewayCloseCodes.DisallowedIntents]:
    "The bot uses an intent that is turned off. Prefix commands need Message Content Intent: turn it on under Bot in the Discord Developer Portal.",
};

/** Logs the state of the Discord connection. discord.js reports a permanent disconnect only through an event. */
export function createConnectionEvents(onFatal: () => void): AnyBotEvent[] {
  return [
    {
      name: Events.ShardDisconnect,
      run: ({ code }, shardId) => {
        const help = CLOSE_CODE_HELP[code] ?? GatewayCloseCodes[code] ?? "Unknown reason";
        logger.fatal(`Shard ${shardId} was disconnected for good (code ${code}). ${help}`);
        onFatal();
      },
    } satisfies BotEvent<Events.ShardDisconnect>,
    {
      name: Events.ShardReconnecting,
      run: (shardId) => logger.warn(`Shard ${shardId} lost its connection, reconnecting`),
    } satisfies BotEvent<Events.ShardReconnecting>,
    {
      name: Events.ShardResume,
      run: (shardId, replayedEvents) => logger.info(`Shard ${shardId} resumed, ${replayedEvents} events replayed`),
    } satisfies BotEvent<Events.ShardResume>,
    {
      name: Events.ShardError,
      run: (error, shardId) => logger.error(error, `Shard ${shardId} connection error`),
    } satisfies BotEvent<Events.ShardError>,
    {
      name: Events.Warn,
      run: (message) => logger.warn(message),
    } satisfies BotEvent<Events.Warn>,
  ];
}
