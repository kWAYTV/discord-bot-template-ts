import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { createShutdown } from "./shutdown.ts";

test("cleans up once, however many signals arrive, then exits", async () => {
  const cleanUp = mock.fn(() => Promise.resolve());
  const exit = mock.fn<(code: number) => void>();
  const shutdown = createShutdown(cleanUp, { exit });
  await Promise.all([shutdown(0), shutdown(1)]);
  assert.equal(cleanUp.mock.callCount(), 1);
  assert.deepEqual(
    exit.mock.calls.map((call) => call.arguments),
    [[0]]
  );
});

test("exits with an error code when the clean-up fails", async () => {
  const exit = mock.fn<(code: number) => void>();
  await createShutdown(() => Promise.reject(new Error("boom")), { exit })(0);
  assert.deepEqual(exit.mock.calls[0]?.arguments, [1]);
});

test("exits with an error code when the clean-up hangs", async () => {
  const exited = Promise.withResolvers<number>();
  const hang = Promise.withResolvers<void>();
  createShutdown(() => hang.promise, { exit: exited.resolve, timeLimitMs: 10 })(0);
  assert.equal(await exited.promise, 1);
  hang.resolve();
});
