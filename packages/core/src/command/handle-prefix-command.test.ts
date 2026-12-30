import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { logger } from "../logger/logger.ts";
import { fakeMessage } from "../testing/fakes.ts";
import type { Command } from "./command.ts";
import { COMMAND_ERROR_MESSAGE } from "./command.ts";
import { createCommandRegistry } from "./command-registry.ts";
import { handlePrefixCommand } from "./handle-prefix-command.ts";

const recordingCommand = (overrides: Partial<Command> = {}) => {
  const calls: string[][] = [];
  const command: Command = {
    name: "echo",
    description: "d",
    runPrefix: (_message, args) => {
      calls.push(args);
      return Promise.resolve();
    },
    ...overrides,
  };
  return { calls, registry: createCommandRegistry([command]) };
};

test("the name is matched in any case and the rest is split into arguments", async () => {
  const { calls, registry } = recordingCommand();
  await handlePrefixCommand(fakeMessage("?? ECHO  one\ttwo\nthree ").message, registry, () => "??");
  assert.deepEqual(calls, [["one", "two", "three"]]);
});

test("messages without the prefix, without a name or from bots are ignored", async () => {
  const { calls, registry } = recordingCommand();
  await handlePrefixCommand(fakeMessage("echo").message, registry, () => "!");
  await handlePrefixCommand(fakeMessage("!").message, registry, () => "!");
  await handlePrefixCommand(fakeMessage("!other").message, registry, () => "!");
  await handlePrefixCommand(fakeMessage("!echo", { bot: true }).message, registry, () => "!");
  assert.deepEqual(calls, []);
});

test("a guild-only command is refused in DMs", async () => {
  const { calls, registry } = recordingCommand({ guildOnly: true });
  const { message, replies } = fakeMessage("!echo", { guildId: null });
  await handlePrefixCommand(message, registry, () => "!");
  assert.deepEqual(calls, []);
  assert.deepEqual(replies, ["This command can only be used in a server."]);
});

test("a failing command is logged and answered", async (t) => {
  const error = t.mock.method(logger, "error", mock.fn());
  const { registry } = recordingCommand({ runPrefix: () => Promise.reject(new Error("boom")) });
  const { message, replies } = fakeMessage("!echo");
  await handlePrefixCommand(message, registry, () => "!");
  assert.deepEqual(replies, [COMMAND_ERROR_MESSAGE]);
  assert.equal(error.mock.callCount(), 1);
});
