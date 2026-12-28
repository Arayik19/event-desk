import type {Layout, PriceInput} from './types.js';
import type {Database} from '../database/create-database.js';

import {Inject, Injectable} from '@nestjs/common';
import {asc, gte, lte, and, sql} from 'drizzle-orm';
import {HotelError} from './hotel-error.js';
import {DATABASE} from '../database/constants.js';
import {calculatePrice} from './calculate-price.js';
import {rooms, bookings, policies, cateringPackages} from '../database/schema.js';

const MAX_POLICIES = 3;

@Injectable()
export class HotelService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  listRooms() {
    return this.database.select().from(rooms).orderBy(asc(rooms.id));
  }

  listPackages() {
    return this.database.select().from(cateringPackages).orderBy(asc(cateringPackages.id));
  }

  /** Finds policies that share any word with the query, best match first. */
  async searchPolicies(query: string) {
    const document = sql`setweight(to_tsvector('english', ${policies.title}), 'C') || to_tsvector('english', ${policies.body})`;
    // plainto_tsquery asks for every word. One shared word is enough here; ranking does the rest.
    const words = sql`replace(plainto_tsquery('english', ${query})::text, '&', '|')::tsquery`;

    return this.database
      .select({title: policies.title, body: policies.body})
      .from(policies)
      .where(sql`(${document}) @@ ${words}`)
      .orderBy(sql`ts_rank(${document}, ${words}) desc`, asc(policies.id))
      .limit(MAX_POLICIES);
  }

  async listPolicyTitles() {
    const rows = await this.database.select({title: policies.title}).from(policies);

    return rows.map(({title}) => title).sort();
  }

  async checkAvailability(startDate: string, endDate: string, guests: number, layout: Layout) {
    const all = await this.listRooms();
    const taken = await this.database
      .select({roomId: bookings.roomId})
      .from(bookings)
      .where(and(lte(bookings.startDate, endDate), gte(bookings.endDate, startDate)));
    const takenIds = new Set(taken.map(({roomId}) => roomId));

    return all.map((room) => {
      const seats = room[`${layout}Seats`];

      return {
        id: room.id,
        name: room.name,
        seats,
        fits: seats >= guests,
        free: !takenIds.has(room.id),
      };
    });
  }

  async price(input: PriceInput) {
    const [allRooms, packages] = await Promise.all([this.listRooms(), this.listPackages()]);

    return calculatePrice(input, allRooms, packages);
  }

  /** Checks once more, right before a quote is saved, that the hotel can keep what it offers. */
  async assertCanHost(input: PriceInput, guests: number, layout: Layout) {
    const status = await this.checkAvailability(input.startDate, input.endDate, guests, layout);
    const chosen = status.filter(({id}) => input.roomIds.includes(id));
    const taken = chosen.filter(({free}) => !free).map(({name}) => name);

    if (taken.length > 0)
      throw new HotelError(`Already booked on these dates: ${taken.join(', ')}.`);

    if (!chosen.some(({fits}) => fits)) {
      throw new HotelError(`None of these rooms seats ${guests} guests in ${layout} layout.`);
    }
  }
}
