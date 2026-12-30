import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { logger } from "@repo/core";

process.env.DISCORD_TOKEN = "fake";
process.env.DATABASE_URL = "postgresql://localhost/unused";
process.env.DEFAULT_PREFIX = "!";

type Read = PromiseWithResolvers<string | undefined>;
let reads: Read[] = [];
mock.module("@repo/db", {
  exports: {
    getGuildPrefix: () => {
      const read: Read = Promise.withResolvers();
      reads.push(read);
      return read.promise;
    },
    setGuildPrefix: () => Promise.resolve(),
  },
});
const { getCurrentPrefix, resolveGuildPrefix, updateGuildPrefix } = await import("./guild-prefix.ts");

beforeEach(() => {
  reads = [];
});

test("a slow first read does not overwrite a newer prefix", async () => {
  const pending = Promise.all([resolveGuildPrefix("1"), resolveGuildPrefix("1"), resolveGuildPrefix("1")]);
  await updateGuildPrefix("1", "?");
  reads[0]?.resolve(undefined);
  await pending;
  assert.equal(reads.length, 1);
  assert.equal(await resolveGuildPrefix("1"), "?");
});

test("a failed read falls back to the default prefix, is logged once a minute and is retried", async (t) => {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: 1_000_000 });
  const error = t.mock.method(logger, "error", mock.fn());
  const resolveWithFailedRead = async () => {
    const prefix = resolveGuildPrefix("2");
    reads.at(-1)?.reject(new Error("database is down"));
    return await prefix;
  };

  assert.equal(await resolveWithFailedRead(), "!");
  assert.equal(await resolveWithFailedRead(), "!");
  assert.equal(error.mock.callCount(), 1);
  t.mock.timers.tick(60_000);
  assert.equal(await resolveWithFailedRead(), "!");
  assert.equal(error.mock.callCount(), 2);

  const recovered = resolveGuildPrefix("2");
  reads.at(-1)?.resolve("$");
  assert.equal(await recovered, "$");
  assert.equal(reads.length, 4);
});

test("a read that hangs falls back to the default prefix, and its late answer is still used", async (t) => {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: 2_000_000 });
  t.mock.method(logger, "error", mock.fn());
  const prefix = resolveGuildPrefix("3");
  t.mock.timers.tick(2000);
  assert.equal(await prefix, "!");
  reads[0]?.resolve("$");
  assert.equal(await resolveGuildPrefix("3"), "$");
  assert.equal(reads.length, 1);
});

test("showing the prefix reports a failed read instead of the default prefix", async () => {
  const prefix = getCurrentPrefix("4");
  reads[0]?.reject(new Error("database is down"));
  await assert.rejects(prefix);
});
