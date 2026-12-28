import type {Database} from './create-database.js';

import {eq} from 'drizzle-orm';
import * as seed from './seed-data.js';
import {rooms, bookings, policies, eventRequests, cateringPackages} from './schema.js';

/** Replaces the hotel and the sample requests. Requests written by visitors are kept. */
export async function seedDatabase(database: Database) {
  await database.transaction(async (tx) => {
    await tx.delete(bookings);
    await tx.delete(rooms);
    await tx.delete(policies);
    await tx.delete(cateringPackages);
    await tx.delete(eventRequests).where(eq(eventRequests.source, 'sample'));

    await tx.insert(rooms).values(seed.rooms);
    await tx.insert(bookings).values(seed.bookings);
    await tx.insert(policies).values(seed.policies);
    await tx.insert(cateringPackages).values(seed.cateringPackages);
    await tx.insert(eventRequests).values(seed.sampleRequests);
  });
}
