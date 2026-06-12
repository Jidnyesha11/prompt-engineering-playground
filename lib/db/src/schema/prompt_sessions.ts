import { pgTable, serial, text, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const promptSessions = pgTable("prompt_sessions", {
  id: serial("id").primaryKey(),
  systemPrompt: text("system_prompt").notNull().default(""),
  userPrompt: text("user_prompt").notNull(),
  response: text("response").notNull(),
  model: text("model").notNull().default("gemini-2.5-flash"),
  executionTimeMs: integer("execution_time_ms").notNull().default(0),
  tokenCount: integer("token_count"),
  isFavorite: boolean("is_favorite").notNull().default(false),
  tags: text("tags"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertPromptSessionSchema = createInsertSchema(promptSessions).omit({
  id: true,
  createdAt: true,
});

export type PromptSession = typeof promptSessions.$inferSelect;
export type InsertPromptSession = z.infer<typeof insertPromptSessionSchema>;
