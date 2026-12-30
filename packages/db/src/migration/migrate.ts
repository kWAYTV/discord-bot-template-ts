import { env } from "../connection/env.ts";
import { runMigrations } from "./run-migrations.ts";

// `drizzle-kit migrate` hides the reason when it fails, so production uses this script instead.
try {
  await runMigrations(env.DATABASE_URL);
  console.log("Database is up to date");
} catch (error) {
  console.error("Could not migrate the database:", error);
  process.exitCode = 1;
}
