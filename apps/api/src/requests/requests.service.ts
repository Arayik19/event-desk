import type {EventRequest, NewEventRequest, EventRequestSummary} from '@event-desk/shared';
import type {Database} from '../database/create-database.js';

import {eq, desc, getTableColumns} from 'drizzle-orm';
import {Inject, Injectable, NotFoundException} from '@nestjs/common';
import {makePreview} from './make-preview.js';
import {DATABASE} from '../database/constants.js';
import {eventRequests} from '../database/schema.js';

type EventRequestRow = typeof eventRequests.$inferSelect;

@Injectable()
export class RequestsService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  /** Samples only: what one visitor writes is never listed for other visitors. */
  async listSamples(): Promise<EventRequestSummary[]> {
    const rows = await this.database
      .select(getTableColumns(eventRequests))
      .from(eventRequests)
      .where(eq(eventRequests.source, 'sample'))
      .orderBy(desc(eventRequests.receivedAt));

    return rows.map(({id, body, subject, highlight, receivedAt, senderName}) => ({
      id,
      subject,
      preview: makePreview(body),
      highlight,
      senderName,
      receivedAt: receivedAt.toISOString(),
    }));
  }

  async findOne(id: string): Promise<EventRequest> {
    const [row] = await this.database.select().from(eventRequests).where(eq(eventRequests.id, id));

    if (!row) throw new NotFoundException('No request with this id');

    return this.toEventRequest(row);
  }

  async create(request: NewEventRequest): Promise<EventRequest> {
    const [row] = await this.database
      .insert(eventRequests)
      .values({...request, source: 'visitor'})
      .returning();

    return this.toEventRequest(row!);
  }

  private toEventRequest(row: EventRequestRow): EventRequest {
    return {...row, receivedAt: row.receivedAt.toISOString()};
  }
}
