import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "./env.ts";

const client = postgres(env.DATABASE_URL);

export const db = drizzle(client);

/** Waits for running queries, then closes every connection. */
export const closeDb = () => client.end();
