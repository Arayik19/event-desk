import {z} from 'zod';

// PostgreSQL text columns cannot store the NUL character, so reject it here instead of failing there.
const text = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .refine((value) => !value.includes('\0'), 'Contains a character that cannot be saved');

/** What a visitor sends when they write their own request. */
export const newEventRequestSchema = z.object({
  senderName: text(1, 80),
  subject: text(1, 120),
  body: text(20, 2000),
});

/** One row in the inbox. `highlight` says what a sample request is there to show. */
export const eventRequestSummarySchema = z.object({
  id: z.uuid(),
  subject: z.string(),
  preview: z.string(),
  highlight: z.string().nullable(),
  senderName: z.string(),
  receivedAt: z.iso.datetime(),
});

export const eventRequestSchema = eventRequestSummarySchema.omit({preview: true}).extend({
  body: z.string(),
  source: z.enum(['sample', 'visitor']),
});

export type EventRequest = z.infer<typeof eventRequestSchema>;
export type NewEventRequest = z.infer<typeof newEventRequestSchema>;
export type EventRequestSummary = z.infer<typeof eventRequestSummarySchema>;
