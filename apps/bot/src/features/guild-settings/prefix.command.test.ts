import assert from "node:assert/strict";
import { mock, test } from "node:test";
import type { ChatInputCommandInteraction } from "discord.js";

process.env.DISCORD_TOKEN = "fake";
process.env.DATABASE_URL = "postgresql://localhost/unused";

const steps: string[] = [];
mock.module("@repo/db", {
  exports: {
    GUILD_PREFIX_MAX_LENGTH: 10,
    getGuildPrefix: () => Promise.resolve(),
    setGuildPrefix: () => Promise.resolve(steps.push("saved")),
  },
});
const { prefixCommand } = await import("./prefix.command.ts");

test("/prefix acknowledges the command before it waits for the database", async () => {
  const interaction = {
    guildId: "1",
    inGuild: () => true,
    options: { getString: () => "?" },
    deferReply: () => Promise.resolve(steps.push("deferred")),
    editReply: (content: string) => Promise.resolve(steps.push(content)),
    reply: () => Promise.resolve(steps.push("replied")),
  } as unknown as ChatInputCommandInteraction;
  await prefixCommand.runSlash(interaction);
  assert.deepEqual(steps, ["deferred", "saved", "Prefix updated to `?`"]);
});
