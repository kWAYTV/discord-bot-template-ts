import type { ClientOptions, GatewayIntentBits } from "discord.js";
import { Client, Events } from "discord.js";
import { createCommandRegistry } from "../command/command-registry.ts";
import { deployCommands } from "../command/deploy-commands.ts";
import type { PrefixResolver } from "../command/handle-prefix-command.ts";
import { handlePrefixCommand } from "../command/handle-prefix-command.ts";
import { handleSlashCommand } from "../command/handle-slash-command.ts";
import { attachEvents } from "../event/attach-events.ts";
import type { AnyBotEvent, BotEvent } from "../event/bot-event.ts";
import { logger } from "../logger/logger.ts";
import { createConnectionEvents } from "./connection-events.ts";
import type { Feature } from "./feature.ts";

export interface BotOptions {
  /**
   * Other discord.js options, such as presence, sweepers or sharding. By default, messages cannot ping
   * everyone or a role. For DMs, add `partials: [Partials.Channel]` here and `DirectMessages` to `intents`.
   */
  clientOptions?: Omit<ClientOptions, "intents">;
  /** Deploy slash commands to this guild only (instant updates). Omit to deploy globally. */
  commandGuildId?: string;
  /** Set to `false` to keep the commands Discord already has. Defaults to `true`. */
  deployCommands?: boolean;
  features: readonly Feature[];
  intents: readonly GatewayIntentBits[];
  /** Called when Discord closes the connection for good, e.g. because the token was reset. Exits with code 1 by default. */
  onFatal?: () => void;
  /** Enables prefix commands. Requires the MessageContent intent. */
  resolvePrefix?: PrefixResolver;
  token: string;
}

export function createBot(options: BotOptions) {
  const client = new Client({
    allowedMentions: { parse: ["users"], repliedUser: true },
    ...options.clientOptions,
    intents: [...options.intents],
  });
  const registry = createCommandRegistry(options.features.flatMap((feature) => feature.commands ?? []));

  const events: AnyBotEvent[] = [
    {
      name: Events.ClientReady,
      once: true,
      run: async (readyClient) => {
        if (options.deployCommands ?? true) {
          await deployCommands(readyClient, registry.commands, options.commandGuildId);
        }
        logger.info(`Ready! Logged in as ${readyClient.user.tag}`);
      },
    } satisfies BotEvent<Events.ClientReady>,
    {
      name: Events.InteractionCreate,
      run: (interaction) => handleSlashCommand(interaction, registry),
    } satisfies BotEvent<Events.InteractionCreate>,
    ...createConnectionEvents(options.onFatal ?? (() => process.exit(1))),
    ...options.features.flatMap((feature) => feature.events ?? []),
  ];

  const { resolvePrefix } = options;
  if (resolvePrefix) {
    events.push({
      name: Events.MessageCreate,
      run: (message) => handlePrefixCommand(message, registry, resolvePrefix),
    } satisfies BotEvent<Events.MessageCreate>);
  }

  const finishRunningEvents = attachEvents(client, events);
  logger.info(`Loaded ${options.features.length} features, ${registry.commands.length} commands`);

  return {
    client,
    start: () => client.login(options.token),
    /** Lets running commands finish, then disconnects. */
    stop: async () => {
      await finishRunningEvents();
      await client.destroy();
    },
  };
}
