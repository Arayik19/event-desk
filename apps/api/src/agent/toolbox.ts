import type {z} from 'zod';
import type {Draft, Price, AgentTool} from '@event-desk/shared';
import type {HotelService} from '../hotel/hotel.service.js';

import {z as zod} from 'zod';
import {agentToolSchema} from '@event-desk/shared';
import {toolSchemas} from './tool-schemas.js';
import {HotelError} from '../hotel/hotel-error.js';
import {formatDates, formatEuros} from '../hotel/format.js';
import {findUnknownAmounts} from './find-unknown-amounts.js';

type Input<T extends AgentTool> = z.infer<(typeof toolSchemas)[T]>;

/** `text` goes back to the AI. `title` and `lines` are shown to people. */
export type ToolResult = {
  tool: AgentTool;
  text: string;
  title: string;
  lines: string[];
  draft?: Draft;
  failed: boolean;
};

/** Runs the agent's tools for one request and remembers every amount they returned. */
export class Toolbox {
  constructor(
    private readonly hotel: HotelService,
    private readonly receivedOn: string,
    private knownAmounts: string,
  ) {}

  async run(name: string, input: unknown): Promise<ToolResult> {
    const tool = agentToolSchema.parse(name);

    try {
      const result = await this.dispatch(tool, input);

      this.knownAmounts += `\n${result.text}`;

      return {...result, tool, failed: false};
    } catch (error) {
      const text = this.explain(error);

      return {tool, text, title: FAILED_TITLES[tool], lines: [text], failed: true};
    }
  }

  private dispatch(tool: AgentTool, input: unknown) {
    switch (tool) {
      case 'search_policies':
        return this.searchPolicies(toolSchemas.search_policies.parse(input));
      case 'check_availability':
        return this.checkAvailability(toolSchemas.check_availability.parse(input));
      case 'calculate_price':
        return this.calculatePrice(toolSchemas.calculate_price.parse(input));
      case 'draft_quote':
        return this.draftQuote(toolSchemas.draft_quote.parse(input));
      case 'draft_reply':
        return this.draftReply(toolSchemas.draft_reply.parse(input));
    }
  }

  private async searchPolicies({query}: Input<'search_policies'>) {
    const found = await this.hotel.searchPolicies(query);

    if (found.length === 0) {
      const titles = await this.hotel.listPolicyTitles();

      return {
        text: `No policy matches. The hotel has policies on: ${titles.join('; ')}.`,
        title: `Searched the policies for “${query}”`,
        lines: ['Nothing found'],
      };
    }

    return {
      text: found.map(({body, title}) => `${title}: ${body}`).join('\n\n'),
      title: `Searched the policies for “${query}”`,
      lines: found.map(({title}) => title),
    };
  }

  private async checkAvailability(input: Input<'check_availability'>) {
    const {guests, layout, endDate, startDate} = input;

    this.assertDates(startDate, endDate);

    const rooms = await this.hotel.checkAvailability(startDate, endDate, guests, layout);
    const lines = rooms.map(
      ({fits, free, name, seats}) =>
        `${name}: ${free ? 'free' : 'already booked'}, seats ${seats}${fits ? '' : ' (too small)'}`,
    );

    return {
      text: rooms.map(({id}, index) => `${id} = ${lines[index]}`).join('\n'),
      title: `Checked rooms for ${guests} guests, ${formatDates(startDate, endDate)}, ${layout} layout`,
      lines,
    };
  }

  private async calculatePrice(input: Input<'calculate_price'>) {
    this.assertDates(input.startDate, input.endDate);

    const price = await this.hotel.price(input);

    return {
      text: describePrice(price).join('\n'),
      title: 'Worked out the price',
      lines: describePrice(price),
    };
  }

  private async draftQuote(input: Input<'draft_quote'>) {
    const {guests, layout, message, staffNotes, ...priceInput} = input;

    this.assertDates(input.startDate, input.endDate);
    await this.hotel.assertCanHost(priceInput, guests, layout);

    const price = await this.hotel.price(priceInput);
    const notes = input.isCharity
      ? [...staffNotes, 'Charity discount applied. Check the registration before you approve.']
      : staffNotes;

    this.assertAmounts(message, describePrice(price).join('\n'));

    return {
      text: 'Saved for staff to review.',
      title: 'Drafted a quote',
      lines: [`Total ${formatEuros(price.totalCents)}`],
      draft: {kind: 'quote' as const, price, message, staffNotes: notes},
    };
  }

  private async draftReply({message, staffNotes}: Input<'draft_reply'>) {
    this.assertAmounts(message);

    return {
      text: 'Saved for staff to review.',
      title: 'Drafted a reply',
      lines: [],
      draft: {kind: 'reply' as const, price: null, message, staffNotes},
    };
  }

  private assertDates(startDate: string, endDate: string) {
    if (endDate < startDate) throw new HotelError('The end date is before the start date.');

    if (startDate <= this.receivedOn) {
      throw new HotelError(
        `The event must start after ${this.receivedOn}, when the email arrived.`,
      );
    }
  }

  private assertAmounts(message: string, extra = '') {
    const unknown = findUnknownAmounts(message, `${this.knownAmounts}\n${extra}`);

    if (unknown.length > 0) {
      throw new HotelError(
        `The message states amounts that no tool gave you: ${unknown.join(', ')}. Remove them or look them up.`,
      );
    }
  }

  private explain(error: unknown) {
    if (error instanceof HotelError) return error.message;
    if (error instanceof zod.ZodError) return `Invalid input. ${zod.prettifyError(error)}`;

    throw error;
  }
}

const FAILED_TITLES: Record<AgentTool, string> = {
  search_policies: 'Could not search the policies',
  check_availability: 'Could not check the rooms',
  calculate_price: 'Could not work out the price',
  draft_quote: 'The quote was stopped by a check',
  draft_reply: 'The reply was stopped by a check',
};

function describePrice({lines, totalCents}: Price) {
  return [
    ...lines.map(
      ({label, detail, amountCents}) => `${label}, ${detail}: ${formatEuros(amountCents)}`,
    ),
    `Total: ${formatEuros(totalCents)}`,
  ];
}
