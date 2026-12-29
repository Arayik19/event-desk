import type {Draft, RunStep, Decision} from '@event-desk/shared';

import {sql} from 'drizzle-orm';
import {
  date,
  text,
  uuid,
  check,
  index,
  jsonb,
  pgEnum,
  boolean,
  integer,
  pgTable,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const requestSource = pgEnum('request_source', ['sample', 'visitor']);
export const runStatus = pgEnum('run_status', ['running', 'done', 'failed']);

/** Money is stored in euro cents, so prices never pick up rounding errors. */
export const rooms = pgTable('rooms', {
  id: text().primaryKey(),
  name: text().notNull(),
  description: text().notNull(),
  theatreSeats: integer('theatre_seats').notNull(),
  classroomSeats: integer('classroom_seats').notNull(),
  banquetSeats: integer('banquet_seats').notNull(),
  dayRateCents: integer('day_rate_cents').notNull(),
});

export const cateringPackages = pgTable('catering_packages', {
  id: text().primaryKey(),
  name: text().notNull(),
  description: text().notNull(),
  personRateCents: integer('person_rate_cents').notNull(),
});

export const policies = pgTable('policies', {
  id: text().primaryKey(),
  title: text().notNull(),
  body: text().notNull(),
});

/** Both dates are included: a one-day event starts and ends on the same date. */
export const bookings = pgTable(
  'bookings',
  {
    id: text().primaryKey(),
    title: text().notNull(),
    roomId: text('room_id')
      .notNull()
      .references(() => rooms.id),
    startDate: date('start_date').notNull(),
    endDate: date('end_date').notNull(),
  },
  (table) => [
    check('bookings_dates_in_order', sql`${table.endDate} >= ${table.startDate}`),
    index('bookings_room_dates').on(table.roomId, table.startDate),
  ],
);

export const eventRequests = pgTable('event_requests', {
  id: uuid().primaryKey().defaultRandom(),
  body: text().notNull(),
  source: requestSource().notNull(),
  subject: text().notNull(),
  highlight: text(),
  senderName: text('sender_name').notNull(),
  receivedAt: timestamp('received_at', {withTimezone: true}).notNull().defaultNow(),
});

/** One attempt by the agent to handle a request. Cost is in millionths of a US dollar. */
export const agentRuns = pgTable(
  'agent_runs',
  {
    id: uuid().primaryKey().defaultRandom(),
    steps: jsonb().$type<RunStep[]>().notNull().default([]),
    draft: jsonb().$type<Draft>(),
    error: text(),
    model: text().notNull(),
    decision: jsonb().$type<Decision>(),
    isReplay: boolean('is_replay').notNull().default(false),
    status: runStatus().notNull().default('running'),
    requestId: uuid('request_id')
      .notNull()
      .references(() => eventRequests.id, {onDelete: 'cascade'}),
    costMicros: integer('cost_micros').notNull().default(0),
    startedAt: timestamp('started_at', {withTimezone: true}).notNull().defaultNow(),
    finishedAt: timestamp('finished_at', {withTimezone: true}),
  },
  (table) => [
    index('agent_runs_request').on(table.requestId, table.startedAt),
    // Two visitors who press the button together must not pay for the same work twice.
    uniqueIndex('agent_runs_one_running')
      .on(table.requestId)
      .where(sql`${table.status} = 'running'`),
  ],
);
