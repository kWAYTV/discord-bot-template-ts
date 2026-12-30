import type { Interaction } from "discord.js";
import { DiscordAPIError, MessageFlags, RESTJSONErrorCodes } from "discord.js";
import { logger } from "../logger/logger.ts";
import { COMMAND_ERROR_MESSAGE } from "./command.ts";
import type { CommandRegistry } from "./command-registry.ts";

/** The interaction expired or was already answered, so another answer would fail too. */
function isUnanswerable(error: unknown): boolean {
  return (
    error instanceof DiscordAPIError &&
    (error.code === RESTJSONErrorCodes.UnknownInteraction ||
      error.code === RESTJSONErrorCodes.InteractionHasAlreadyBeenAcknowledged)
  );
}

export async function handleSlashCommand(interaction: Interaction, registry: CommandRegistry) {
  if (!interaction.isChatInputCommand()) {
    return;
  }

  const command = registry.find(interaction.commandName);
  if (!command?.runSlash) {
    logger.warn(`Unknown slash command: ${interaction.commandName}`);
    await interaction.reply({ content: "This command is no longer available.", flags: MessageFlags.Ephemeral });
    return;
  }

  try {
    await command.runSlash(interaction);
  } catch (error) {
    logger.error(error, `Slash command "${interaction.commandName}" failed`);
    if (isUnanswerable(error)) {
      return;
    }

    const reply = { content: COMMAND_ERROR_MESSAGE, flags: MessageFlags.Ephemeral } as const;
    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(reply);
    } else {
      await interaction.reply(reply);
    }
  }
}
