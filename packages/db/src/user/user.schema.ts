import { pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";

/** Example table. The bot does not use it. */
export const users = pgTable("users", {
  id: varchar("id", { length: 255 }).primaryKey(), // Discord user ID
  username: text("username").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
