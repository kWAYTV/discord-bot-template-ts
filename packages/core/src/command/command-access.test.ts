import assert from "node:assert/strict";
import { test } from "node:test";
import type { Client, RESTPostAPIChatInputApplicationCommandsJSONBody } from "discord.js";
import { InteractionContextType, PermissionFlagsBits } from "discord.js";
import { fakeMessage } from "../testing/fakes.ts";
import type { Command } from "./command.ts";
import { createCommandRegistry } from "./command-registry.ts";
import { deployCommands } from "./deploy-commands.ts";
import { handlePrefixCommand } from "./handle-prefix-command.ts";

const deployedBody = async (command: Command) => {
  let sent: RESTPostAPIChatInputApplicationCommandsJSONBody[] = [];
  const put = (_route: string, options: { body: typeof sent }) => {
    sent = options.body;
    return Promise.resolve();
  };
  await deployCommands({ application: { id: "1" }, rest: { put } } as unknown as Client<true>, [command]);
  const [body] = sent;
  assert.ok(body);
  return body;
};

const createCommand = (overrides: Partial<Command>) => {
  const calls: string[] = [];
  const command: Command = {
    name: "locked",
    description: "d",
    runSlash: () => Promise.resolve(),
    runPrefix: (message) => {
      calls.push(message.content);
      return Promise.resolve();
    },
    ...overrides,
  };
  return { calls, command };
};

for (const defaultMemberPermissions of [[], 0n]) {
  test(`empty permissions (${typeof defaultMemberPermissions}) mean administrators only`, async () => {
    const { calls, command } = createCommand({ defaultMemberPermissions });
    const registry = createCommandRegistry([command]);
    assert.equal((await deployedBody(command)).default_member_permissions, "0");

    const member = fakeMessage("!locked", { permissions: PermissionFlagsBits.ManageGuild });
    await handlePrefixCommand(member.message, registry, () => "!");
    assert.deepEqual(calls, []);
    assert.deepEqual(member.replies, ["You don't have permission to use this command."]);

    const admin = fakeMessage("!locked", { permissions: PermissionFlagsBits.Administrator });
    await handlePrefixCommand(admin.message, registry, () => "!");
    assert.equal(calls.length, 1);
  });
}

test("a command with permissions is server-only for slash and prefix alike", async () => {
  const { calls, command } = createCommand({ defaultMemberPermissions: "ManageGuild" });
  assert.deepEqual((await deployedBody(command)).contexts, [InteractionContextType.Guild]);
  await handlePrefixCommand(
    fakeMessage("!locked", { guildId: null }).message,
    createCommandRegistry([command]),
    () => "!"
  );
  assert.deepEqual(calls, []);
});

test("a command without rules is open to everyone everywhere", async () => {
  const { calls, command } = createCommand({});
  const body = await deployedBody(command);
  assert.equal(body.contexts, undefined);
  assert.equal(body.default_member_permissions, null);
  await handlePrefixCommand(
    fakeMessage("!locked", { guildId: null }).message,
    createCommandRegistry([command]),
    () => "!"
  );
  assert.equal(calls.length, 1);
});
