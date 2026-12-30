import type { Message } from "discord.js";
import { PermissionFlagsBits, PermissionsBitField } from "discord.js";
import type { Command } from "./command.ts";

type AccessRules = Pick<Command, "defaultMemberPermissions" | "guildOnly">;

/** DMs have no member permissions to check, so a command that needs any is server-only. */
export function isGuildOnly({ defaultMemberPermissions, guildOnly }: AccessRules): boolean {
  return guildOnly || defaultMemberPermissions !== undefined;
}

/**
 * Applies the same rules Discord enforces for slash commands to prefix commands.
 * Returns why the author may not run the command, or `undefined` if they may.
 */
export function getPrefixCommandDenial(message: Message, command: AccessRules): string | undefined {
  if (!message.inGuild()) {
    return isGuildOnly(command) ? "This command can only be used in a server." : undefined;
  }

  const { defaultMemberPermissions } = command;
  if (defaultMemberPermissions === undefined) {
    return;
  }

  // Discord reads an empty permission set as "administrators only".
  const required = PermissionsBitField.resolve(defaultMemberPermissions) || PermissionFlagsBits.Administrator;
  const isAllowed = message.member?.permissions.has(required) ?? false;
  return isAllowed ? undefined : "You don't have permission to use this command.";
}
