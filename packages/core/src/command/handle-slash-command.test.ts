import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { logger } from "../logger/logger.ts";
import { fakeInteraction } from "../testing/fakes.ts";
import { createCommandRegistry } from "./command-registry.ts";
import { handleSlashCommand } from "./handle-slash-command.ts";

test("an unknown command is answered", async (t) => {
  t.mock.method(logger, "warn", mock.fn());
  const { interaction, responses } = fakeInteraction("removed");
  await handleSlashCommand(interaction, createCommandRegistry([]));
  assert.deepEqual(responses, ["reply"]);
});

const failingRegistry = (error: unknown) =>
  createCommandRegistry([{ name: "fail", description: "d", runSlash: () => Promise.reject(error) }]);

for (const { state, expected } of [
  { state: {}, expected: "reply" },
  { state: { deferred: true }, expected: "followUp" },
  { state: { replied: true }, expected: "followUp" },
]) {
  test(`a failing command answers with ${expected} when the state is ${JSON.stringify(state)}`, async (t) => {
    t.mock.method(logger, "error", mock.fn());
    const { interaction, responses } = fakeInteraction("fail", state);
    await handleSlashCommand(interaction, failingRegistry(new Error("boom")));
    assert.deepEqual(responses, [expected]);
  });
}
