import type { Interaction, Message } from "discord.js";
import { PermissionsBitField } from "discord.js";

interface FakeMessageOptions {
  bot?: boolean;
  /** `null` sends the message as a DM. */
  guildId?: string | null;
  permissions?: bigint;
}

/** A message that records its replies instead of sending them. */
export function fakeMessage(content: string, options: FakeMessageOptions = {}) {
  const { bot = false, guildId = "1", permissions = 0n } = options;
  const replies: string[] = [];
  const message = {
    author: { bot },
    content,
    guildId,
    inGuild: () => guildId !== null,
    member: guildId === null ? null : { permissions: new PermissionsBitField(permissions) },
    reply: (text: string) => Promise.resolve(replies.push(text)),
  } as unknown as Message;
  return { message, replies };
}

/** A slash command interaction that records which response method was used. */
export function fakeInteraction(commandName: string, state: { deferred?: boolean; replied?: boolean } = {}) {
  const responses: string[] = [];
  const interaction = {
    commandName,
    deferred: state.deferred ?? false,
    replied: state.replied ?? false,
    isChatInputCommand: () => true,
    reply: () => Promise.resolve(responses.push("reply")),
    followUp: () => Promise.resolve(responses.push("followUp")),
  } as unknown as Interaction;
  return { interaction, responses };
}
