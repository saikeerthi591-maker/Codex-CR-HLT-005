import { jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'

export const medikioskSessions = pgTable('medikiosk_sessions', {
  id: uuid('id').primaryKey(),
  status: text('status').notNull().default('draft'),
  patient: jsonb('patient').notNull().default({}),
  answers: jsonb('answers').notNull().default([]),
  documents: jsonb('documents').notNull().default([]),
  summary: jsonb('summary').notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export type MedikioskRow = typeof medikioskSessions.$inferSelect
export type MedikioskInsert = typeof medikioskSessions.$inferInsert

