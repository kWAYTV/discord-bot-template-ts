import assert from "node:assert/strict";
import { test } from "node:test";
import type { Command } from "./command.ts";
import { createCommandRegistry } from "./command-registry.ts";

const DUPLICATE = /Duplicate command name or alias: "pong"/u;

const command = (name: string, aliases: string[]): Command => ({ name, aliases, description: "d" });

test("aliases are found in any case", () => {
  const ping = command("ping", ["Pong"]);
  const registry = createCommandRegistry([ping]);
  assert.equal(registry.find("Pong"), ping);
  assert.equal(registry.find("pong"), ping);
});

test("two commands cannot share a name or alias", () => {
  assert.throws(() => createCommandRegistry([command("ping", ["Pong"]), command("pong", [])]), DUPLICATE);
});

test("a command may repeat its own name with other capitals", () => {
  const ping = command("ping", ["Ping"]);
  assert.equal(createCommandRegistry([ping]).find("PING"), ping);
});
