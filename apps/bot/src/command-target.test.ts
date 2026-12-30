import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { logger } from "@repo/core";
import { getCommandTarget } from "./command-target.ts";

const base = { NODE_ENV: "development", DEV_GUILD_ID: undefined, DEV_GLOBAL_COMMANDS: false } as const;

test("production deploys globally, with a warning when DEV_GUILD_ID is set", (t) => {
  const warn = t.mock.method(logger, "warn", mock.fn());
  assert.deepEqual(getCommandTarget({ ...base, NODE_ENV: "production" }), { deployCommands: true });
  assert.equal(warn.mock.callCount(), 0);
  assert.deepEqual(getCommandTarget({ ...base, NODE_ENV: "production", DEV_GUILD_ID: "1" }), { deployCommands: true });
  assert.equal(warn.mock.callCount(), 1);
});

test("development deploys to DEV_GUILD_ID only", () => {
  assert.deepEqual(getCommandTarget({ ...base, DEV_GUILD_ID: "1" }), { deployCommands: true, commandGuildId: "1" });
});

test("development without DEV_GUILD_ID leaves the global commands alone and says so", (t) => {
  const warn = t.mock.method(logger, "warn", mock.fn());
  assert.deepEqual(getCommandTarget(base), { deployCommands: false });
  assert.equal(warn.mock.callCount(), 1);
});

test("development can deploy globally when asked to", () => {
  assert.deepEqual(getCommandTarget({ ...base, DEV_GLOBAL_COMMANDS: true }), { deployCommands: true });
});
