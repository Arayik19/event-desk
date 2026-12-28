import type {EventRequestSummary} from '@event-desk/shared';

import {eventRequestSummarySchema} from '@event-desk/shared';
import {callApi} from '@/utils/call-api';

export async function fetchSamples(): Promise<EventRequestSummary[]> {
  const response = await callApi('/requests');

  if (!response.ok) throw new Error(`The API answered ${response.status}`);

  return eventRequestSummarySchema.array().parse(await response.json());
}
