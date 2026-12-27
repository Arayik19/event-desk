import type {EventRequest} from '@event-desk/shared';

import {z} from 'zod';
import {cache} from 'react';
import {notFound} from 'next/navigation';
import {eventRequestSchema} from '@event-desk/shared';
import {callApi} from '@/utils/call-api';

/** Cached per visit, so the page and its title share one call. */
export const fetchRequest = cache(async (id: string): Promise<EventRequest> => {
  if (!z.uuid().safeParse(id).success) notFound();

  const response = await callApi(`/requests/${id}`);

  if (response.status === 404) notFound();
  if (!response.ok) throw new Error(`The API answered ${response.status}`);

  return eventRequestSchema.parse(await response.json());
});
