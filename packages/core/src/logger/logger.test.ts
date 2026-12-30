import assert from "node:assert/strict";
import { test } from "node:test";
import { DiscordAPIError, RESTJSONErrorCodes } from "discord.js";
import { pino } from "pino";
import { loggerOptions } from "./logger.ts";

const log = (error: unknown) => {
  const lines: string[] = [];
  const destination = { write: (line: string) => lines.push(line) };
  pino({ ...loggerOptions({}), transport: undefined }, destination).error(error, "failed");
  return lines.join("");
};

for (const path of ["interactions/1/SECRET/callback", "webhooks/2/SECRET/messages/@original"]) {
  test(`the token in ${path} is not logged`, () => {
    const url = `https://discord.com/api/v10/${path}`;
    const code = RESTJSONErrorCodes.UnknownInteraction;
    const line = log(new DiscordAPIError({ code, message: "Unknown interaction" }, code, 404, "POST", url, {}));
    assert.ok(!line.includes("SECRET"), line);
    assert.ok(line.includes("[redacted]") && line.includes("Unknown interaction"), line);
  });
}

test("an err field that is not an error is logged as it is", () => {
  assert.ok(log({ err: "plain text" }).includes("plain text"));
});

test("an empty or unknown LOG_LEVEL falls back to info", () => {
  assert.equal(loggerOptions({ LOG_LEVEL: "" }).level, "info");
  assert.equal(loggerOptions({ LOG_LEVEL: "loud" }).level, "info");
  assert.equal(loggerOptions({ LOG_LEVEL: "debug" }).level, "debug");
  assert.equal(loggerOptions({ LOG_LEVEL: "silent" }).level, "silent");
});
