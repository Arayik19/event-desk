import type {Database} from './create-database.js';

import {eq, and, sql, notInArray} from 'drizzle-orm';
import * as seed from './seed-data.js';
import {rooms, bookings, policies, eventRequests, cateringPackages} from './schema.js';

/** Replaces the hotel and updates the sample requests. Visitors' requests and all agent runs are kept. */
export async function seedDatabase(database: Database) {
  await database.transaction(async (tx) => {
    await tx.delete(bookings);
    await tx.delete(rooms);
    await tx.delete(policies);
    await tx.delete(cateringPackages);

    await tx.insert(rooms).values(seed.rooms);
    await tx.insert(bookings).values(seed.bookings);
    await tx.insert(policies).values(seed.policies);
    await tx.insert(cateringPackages).values(seed.cateringPackages);

    const sampleIds = seed.sampleRequests.map(({id}) => id!);

    await tx
      .delete(eventRequests)
      .where(and(eq(eventRequests.source, 'sample'), notInArray(eventRequests.id, sampleIds)));
    await tx
      .insert(eventRequests)
      .values(seed.sampleRequests)
      .onConflictDoUpdate({
        target: eventRequests.id,
        set: {
          body: sql`excluded.body`,
          subject: sql`excluded.subject`,
          highlight: sql`excluded.highlight`,
          senderName: sql`excluded.sender_name`,
          receivedAt: sql`excluded.received_at`,
        },
      });
  });
}
