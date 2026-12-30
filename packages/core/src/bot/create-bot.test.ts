import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { Events, GatewayCloseCodes, GatewayIntentBits } from "discord.js";
import { logger } from "../logger/logger.ts";
import type { BotOptions } from "./create-bot.ts";
import { createBot } from "./create-bot.ts";

const TOKEN_HELP = /4004.*token/u;
const INTENT_HELP = /Message Content Intent.*Developer Portal/u;

const bot = (options: Partial<BotOptions> = {}) =>
  createBot({ token: "fake", features: [], intents: [GatewayIntentBits.Guilds], ...options });

const closeEvent = (code: number) => ({ code, reason: "", wasClean: true });

test("a permanent disconnect is logged as fatal and reported to the app", (t) => {
  const fatal = t.mock.method(logger, "fatal", mock.fn());
  const onFatal = mock.fn<() => void>();
  bot({ onFatal }).client.emit(Events.ShardDisconnect, closeEvent(GatewayCloseCodes.AuthenticationFailed), 0);
  assert.equal(onFatal.mock.callCount(), 1);
  assert.match(String(fatal.mock.calls[0]?.arguments), TOKEN_HELP);
});

test("refused intents name the setting to turn on", (t) => {
  const fatal = t.mock.method(logger, "fatal", mock.fn());
  bot({ onFatal: mock.fn<() => void>() }).client.emit(
    Events.ShardDisconnect,
    closeEvent(GatewayCloseCodes.DisallowedIntents),
    0
  );
  assert.match(String(fatal.mock.calls[0]?.arguments), INTENT_HELP);
});

test("without onFatal, a permanent disconnect exits with an error code", (t) => {
  t.mock.method(logger, "fatal", mock.fn());
  const exit = t.mock.method(process, "exit", mock.fn());
  bot().client.emit(Events.ShardDisconnect, closeEvent(GatewayCloseCodes.AuthenticationFailed), 0);
  assert.deepEqual(exit.mock.calls[0]?.arguments, [1]);
});

test("connection problems and warnings are logged", (t) => {
  const warn = t.mock.method(logger, "warn", mock.fn());
  const error = t.mock.method(logger, "error", mock.fn());
  const info = t.mock.method(logger, "info", mock.fn());
  const { client } = bot();
  const infoBefore = info.mock.callCount();
  client.emit(Events.ShardReconnecting, 0);
  client.emit(Events.Warn, "careful");
  client.emit(Events.ShardError, new Error("socket"), 0);
  client.emit(Events.ShardResume, 0, 3);
  assert.equal(warn.mock.callCount(), 2);
  assert.equal(error.mock.callCount(), 1);
  assert.equal(info.mock.callCount(), infoBefore + 1);
});

test("stop lets a running handler finish before disconnecting and ignores new events", async (t) => {
  const steps: string[] = [];
  const gate = Promise.withResolvers<void>();
  const { client, stop } = bot({
    features: [
      {
        name: "slow",
        events: [
          {
            name: Events.Debug,
            run: async (message: string) => {
              steps.push(`${message} started`);
              await gate.promise;
              steps.push(`${message} finished`);
            },
          },
        ],
      },
    ],
  });
  t.mock.method(client, "destroy", () => Promise.resolve(steps.push("disconnected")));

  client.emit(Events.Debug, "first");
  const stopped = stop();
  client.emit(Events.Debug, "second");
  gate.resolve();
  await stopped;
  assert.deepEqual(steps, ["first started", "first finished", "disconnected"]);
});
