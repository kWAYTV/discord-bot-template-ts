import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import postgres from "postgres";
import { runMigrations } from "./run-migrations.ts";

/** A server where the tests may create and drop databases of their own. */
const serverUrl = process.env.TEST_DATABASE_URL;
const FIRST_MIGRATION = new URL("../../drizzle/0000_silent_mach_iv.sql", import.meta.url);

if (serverUrl) {
  const server = postgres(serverUrl, { max: 1 });
  const databases: string[] = [];

  const createDatabase = async () => {
    const name = `test_${randomUUID().replaceAll("-", "")}`;
    await server.unsafe(`CREATE DATABASE ${name}`);
    databases.push(name);
    const url = new URL(serverUrl);
    url.pathname = `/${name}`;
    return url.href;
  };

  const query = async (url: string, ...statements: string[]) => {
    const client = postgres(url, { max: 1 });
    try {
      let rows: Record<string, unknown>[] = [];
      for (const statement of statements) {
        // biome-ignore lint/performance/noAwaitInLoops: statements depend on each other
        rows = [...(await client.unsafe(statement))];
      }
      return rows;
    } finally {
      await client.end();
    }
  };

  before(() => server`SELECT 1`);
  after(async () => {
    await Promise.all(databases.map((name) => server.unsafe(`DROP DATABASE ${name}`)));
    await server.end();
  });

  test("an empty database gets every table, and a second run changes nothing", async () => {
    const url = await createDatabase();
    await runMigrations(url);
    const applied = await query(url, "SELECT hash FROM drizzle.__drizzle_migrations");
    await runMigrations(url);
    assert.deepEqual(await query(url, "SELECT hash FROM drizzle.__drizzle_migrations"), applied);
    assert.deepEqual(await query(url, "SELECT * FROM guilds"), []);
  });

  test("a database created with push is adopted and keeps its data", async () => {
    const url = await createDatabase();
    const createTables = (await readFile(FIRST_MIGRATION, "utf8")).replaceAll("IF NOT EXISTS ", "");
    await query(url, createTables, "INSERT INTO guilds (id, prefix) VALUES ('1', '?')");
    await runMigrations(url);
    assert.deepEqual(await query(url, "SELECT id, prefix FROM guilds"), [{ id: "1", prefix: "?" }]);
  });
} else {
  test("migrations", { skip: "TEST_DATABASE_URL is not set" });
}

test("an unreachable database is reported instead of ignored", async () => {
  await assert.rejects(runMigrations("postgresql://postgres:postgres@127.0.0.1:1/postgres"));
});
