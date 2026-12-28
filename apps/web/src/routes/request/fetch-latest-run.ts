import type {AgentRun} from '@event-desk/shared';

import {latestRunSchema} from '@event-desk/shared';
import {callApi} from '@/utils/call-api';

export async function fetchLatestRun(requestId: string): Promise<AgentRun | null> {
  const response = await callApi(`/requests/${requestId}/runs/latest`);

  if (!response.ok) throw new Error(`The API answered ${response.status}`);

  return latestRunSchema.parse(await response.json()).run;
}
