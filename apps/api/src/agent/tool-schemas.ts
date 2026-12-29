import {z} from 'zod';
import {agentToolSchema} from '@event-desk/shared';

const layout = z.enum(['theatre', 'classroom', 'banquet']);
const guests = z.int().min(1).max(5000);
const startDate = z.iso.date();
const endDate = z.iso.date().describe('Last day of the event. Same as startDate for one day.');

const priceInput = z.object({
  roomIds: z.string().array().min(1).describe('Room ids from the hotel list'),
  startDate,
  endDate,
  isCharity: z.boolean().describe('True only if the customer says they are a charity'),
  catering: z
    .object({
      packageId: z.string().describe('Package id from the hotel list'),
      people: z.int().min(1).max(5000),
      servings: z.int().min(1).max(30).describe('How many times each person gets it in total'),
    })
    .array(),
});

const staffNotes = z
  .string()
  .array()
  .describe('Short notes in English for hotel staff: assumptions, risks, things to check');

export const toolSchemas = {
  search_policies: z.object({query: z.string().min(1).describe('A few English keywords')}),
  check_availability: z.object({startDate, endDate, guests, layout}),
  calculate_price: priceInput,
  draft_quote: priceInput.extend({
    guests,
    layout,
    message: z.string().min(1).describe('Email to the customer, in their language'),
    staffNotes,
  }),
  draft_reply: z.object({
    message: z.string().min(1).describe('Email to the customer, in their language'),
    staffNotes,
  }),
} satisfies Record<z.infer<typeof agentToolSchema>, z.ZodType>;

export const toolDescriptions: Record<z.infer<typeof agentToolSchema>, string> = {
  search_policies:
    'Search the hotel policies, such as cancellation, deposit, discounts, dietary needs, access and opening hours. Use it before you state any rule to the customer.',
  check_availability:
    'List every room for the given dates, with its seats in the given layout, whether it fits the guests, and whether it is free. Call it again to try other dates.',
  calculate_price:
    'Work out the full price for rooms and catering, with any discount the hotel gives. This is the only source of prices.',
  draft_quote:
    'Finish the job with a quote for staff to approve. The price table is added below your message by code. Fails if a room is taken or too small.',
  draft_reply:
    'Finish the job with a reply and no quote: a question when an essential detail is missing, or a polite no when the hotel cannot host the event.',
};
